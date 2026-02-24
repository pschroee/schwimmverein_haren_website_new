import React, { useEffect, useRef, useState } from "react"
import SignatureModal from "./SignatureModal"
import type { StrokeData } from "./SignatureCanvas"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useFieldArray, useForm } from "react-hook-form"
import iban from "iban"
import ReactInputMask from "react-input-mask"
import { format } from "date-fns"

const dontStartOrEndWhitespaceRegex = /^(?! ).*(?<! )$/
const dontStartOrEndWhitespaceRegexMessage = "Das erste und das letzte Zeichen dürfen keine Leerzeichen sein"
const telephoneRegex = /^[0-9]*\/*(\+49)*[ ]*(\([0-9]+\))*([ ]*(-|–)*[ ]*[0-9]+)*$/
const zipRegex = /^\d{5}$/
const bicRegex = /^([A-Z]{6}[A-Z2-9][A-NP-Z1-9])(X{3}|[A-WY-Z0-9][A-Z0-9]{2})?$/
const minOneCharacterMessage = "Bitte mindestens ein Zeichen eingeben"

declare global {
  interface Window {
    grecaptcha: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

const RECAPTCHA_SITE_KEY = import.meta.env.PUBLIC_RECAPTCHA_SITE_KEY;

const schema = z.object({
  website: z.string().refine(data => !data, {message: "Dieses Feld muss leer sein"}),
  first_name: z.string().min(1, {message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
  last_name: z.string().min(1,{message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
  gender: z.enum(["m", "w", "d"], {message: "Bitte Geschlecht auswählen"}),
  birthday: z.coerce.date({errorMap: () => ({message: "Bitte Geburtsdatum eingeben"})}).refine((data) => data < new Date(), { message: "Das Geburtsdatum darf nicht in der Zukunft liegen" }).refine((data) => data.getFullYear() >= 1900, { message: "Das Jahr muss mindestens 1900 betragen" }).transform(date => format(date, "yyyy-MM-dd")),
  street: z.string().min(1, {message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
  zip: z.string().regex(zipRegex, {message: "Bitte gültige PLZ eingeben"}),
  city: z.string().min(1, {message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
  telephone: z.string().regex(telephoneRegex, {message: "Bitte gültige Telefonnummer eingeben"}).optional(),
  mobile: z.string().regex(telephoneRegex, {message: "Bitte gültige Telefonnummer eingeben"}).optional(),
  email: z.string().email({message: "Bitte gültige E-Mail-Adresse eingeben"}),
  iban: z.string().transform(value => value.replaceAll(" ", "")).refine(data => iban.isValid(data), {message: "Bitte gültige IBAN eingeben"}),
  bic: z.string().regex(bicRegex, {message: "Bitte gültige BIC eingeben"}),
  account_owner: z.string().min(1, {message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
  notes: z.string().max(5000).optional(),
  check_privacy: z.boolean().refine(bool => bool === true, "Bitte der Datenschutzerklärung zustimmen"),
  additional_members: z.object({
    first_name: z.string().min(1, {message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
    last_name: z.string().min(1,{message: minOneCharacterMessage}).regex(dontStartOrEndWhitespaceRegex, {message: dontStartOrEndWhitespaceRegexMessage}),
    gender: z.enum(["m", "w", "d"], {message: "Bitte Geschlecht auswählen"}),
    birthday: z.coerce.date({errorMap: () => ({message: "Bitte Geburtsdatum eingeben"})}).refine((data) => data < new Date(), { message: "Das Geburtsdatum darf nicht in der Zukunft liegen" }).refine((data) => data.getFullYear() >= 1900, { message: "Das Jahr muss mindestens 1900 betragen" }).transform(date => format(date, "yyyy-MM-dd")),
  }).array(),
  signature_membership: z.string().min(1, {message: "Bitte unterschreiben"}).default(""),
  signature_sepa: z.string().min(1, {message: "Bitte unterschreiben"}).default(""),
})

type Props = {}

function AnmeldungForm({}: Props): React.JSX.Element {
  const [signatureModal, setSignatureModal] = useState<"membership" | "sepa" | null>(null)
  const membershipStrokesRef = useRef<StrokeData>([])
  const sepaStrokesRef = useRef<StrokeData>([])

  type IFormInput = z.infer<typeof schema>;

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    setError,
    getValues
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    mode: "onTouched",
  })

  async function lookupBic() {
    const rawIban = (getValues("iban") || "").replaceAll(" ", "")
    if (!iban.isValid(rawIban)) return
    try {
      const response = await fetch(`https://openiban.com/validate/${rawIban}?getBIC=true`)
      if (response.ok) {
        const data = await response.json()
        if (data?.bankData?.bic) {
          setValue("bic", data.bankData.bic, { shouldValidate: true })
        }
      }
    } catch {
      // BIC muss manuell eingegeben werden
    }
  }

  const { fields, append, remove } = useFieldArray({
    control,
    name: "additional_members",
  });

  const onSubmit = async (data: IFormInput) => {
    try {
      // Get reCAPTCHA token
      const recaptchaToken = await new Promise<string>((resolve, reject) => {
        window.grecaptcha.ready(() => {
          window.grecaptcha
            .execute(RECAPTCHA_SITE_KEY, { action: "signup" })
            .then(resolve)
            .catch(reject)
        })
      })

      const request = await fetch("/.netlify/functions/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ ...data, recaptcha_token: recaptchaToken })
      })
      if (!request.ok) {
        try {
          const errorData = await request.json()
          setError("root", {message: errorData.message || "Ein Fehler ist aufgetreten. Bitte versuche es später erneut."})
        } catch {
          setError("root", {message: "Ein Fehler ist aufgetreten. Bitte versuche es später erneut."})
        }
        return
      }
      window.location.href = "/ueber-uns/mitgliedschaft/online-anmeldung/erfolgreich/"
    } catch(e: unknown) {
      if (e instanceof Error) {
        setError("root", {message: e.message})
      }
    }
  }

  useEffect(() => {
    // Load reCAPTCHA v3 script
    if (!document.querySelector(`script[src*="recaptcha"]`)) {
      const script = document.createElement("script")
      script.src = `https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`
      script.async = true
      document.head.appendChild(script)
    }
  }, [])

  return (
    <div>
      <p className="text-sm text-gray-500 mb-6">
        Weitere Informationen zur Mitgliedschaft findest du auf unserer{" "}
        <a href="/ueber-uns/mitgliedschaft/" target="_blank" className="text-blue-600 hover:underline">Mitgliedschaftsseite</a>.
      </p>
      <form onSubmit={handleSubmit(onSubmit)}>
        <h2 className="text-lg font-bold mb-2">Persönliche Daten</h2>
        <div className="grid gap-6 mb-6 md:grid-cols-12">
          <div className="md:col-span-6">
            <div style={{ position: "absolute", left: "-9999px", opacity: 0, height: 0, overflow: "hidden" }}>
              <label htmlFor="website">Website</label>
              <input {...register("website")} id="website" tabIndex={-1} autoComplete="off" />
            </div>
            <label
              htmlFor="first_name"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Vorname *
            </label>
            <input
              {...register("first_name")}
              type="text"
              id="first_name"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Vorname"
            />
            {errors.first_name && <p className="text-red-500 mt-2">{errors.first_name?.message}</p>}
          </div>
          <div className="md:col-span-6">
            <label
              htmlFor="last_name"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Nachname *
            </label>
            <input
              {...register("last_name")}
              id="last_name"
              type="text"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Nachname"
            />
            {errors.last_name && <p className="text-red-500 mt-2">{errors.last_name?.message}</p>}
          </div>
          <div className="md:col-span-6">
            <label
              htmlFor="gender"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Geschlecht *
            </label>
            <select
              {...register("gender")}
              id="gender"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              defaultValue={""}
            >
              <option disabled value="">
                Geschlecht wählen
              </option>
              <option value="m">männlich</option>
              <option value="w">weiblich</option>
              <option value="d">divers</option>
            </select>
            { errors.gender && <p className="text-red-500 mt-2">{errors.gender?.message}</p>}
          </div>
          <div className="md:col-span-6">
            <label
              htmlFor="birthday"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Geburtstag *
            </label>
            <input
              {...register("birthday")}
              type="date"
              id="birthday"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            />
            {errors.birthday && <p className="text-red-500 mt-2">{errors.birthday?.message}</p>}
          </div>
        </div>
        <h2 className="text-lg font-bold mb-2 mt-5">Adresse</h2>
        <div className="grid gap-6 mb-6 md:grid-cols-12">
          <div className="md:col-span-12">
            <label
              htmlFor="street"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Straße und Hausnummer *
            </label>
            <input
              {...register("street")}
              type="text"
              id="street"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Straße und Hausnummer"
            />
            {errors.street && <p className="text-red-500 mt-2">{errors.street?.message}</p>}
          </div>
          <div className="md:col-span-6">
            <label
              htmlFor="zip"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              PLZ *
            </label>
            <input
              {...register("zip")}
              type="text"
              id="zip"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="PLZ"
            />
            { errors.zip && <p className="text-red-500 mt-2">{errors.zip?.message}</p>}

          </div>
          <div className="md:col-span-6">
            <label
              htmlFor="city"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Ort *
            </label>
            <input
              {...register("city")}
              type="text"
              id="city"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Ort"
            />
            {errors.city && <p className="text-red-500 mt-2">{errors.city?.message}</p>}
          </div>
        </div>
        <h2 className="text-lg font-bold mb-2 mt-5">Kontakt</h2>
        <div className="grid gap-6 mb-6 md:grid-cols-12">
          <div className="md:col-span-6">
            <label
              htmlFor="telephone"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Telefon
            </label>
            <input
              {...register("telephone")}
              type="tel"
              id="telephone"
              inputMode="tel"
              onKeyDown={(e) => { if (/[a-zA-Z]/.test(e.key) && e.key.length === 1) e.preventDefault() }}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Telefon"
            />
            {errors.telephone && <p className="text-red-500 mt-2">{errors.telephone?.message}</p>}
          </div>
          <div className="md:col-span-6">
            <label
              htmlFor="mobile"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Mobil
            </label>
            <input
              {...register("mobile")}
              type="tel"
              id="mobile"
              inputMode="tel"
              onKeyDown={(e) => { if (/[a-zA-Z]/.test(e.key) && e.key.length === 1) e.preventDefault() }}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Mobil"
            />
            {errors.mobile && <p className="text-red-500 mt-2">{errors.mobile?.message}</p>}
          </div>
          <div className="md:col-span-12">
            <label
              htmlFor="email"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              E-Mail-Adresse *
            </label>
            <input
              {...register("email")}
              type="email"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="E-Mail-Adresse"
            />
            {errors.email && <p className="text-red-500 mt-2">{errors.email?.message}</p>}
          </div>
        </div>
        {fields.length > 0 && (
          <h2 className="text-lg font-bold mb-2">Weitere Mitglieder</h2>
        )}
        {fields &&
          fields.map((field, index) => {
            return (
              <div key={field.id}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold mb-2">Mitglied {index + 2}</h3>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="h-fit text-white bg-red-700 hover:bg-red-800 focus:ring-4 focus:ring-red-300 focus:outline-none font-medium rounded-lg text-sm p-1 text-center inline-flex items-center dark:bg-red-600 dark:hover:bg-red-700 dark:focus:ring-red-900"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="w-6 h-6"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                  </button>
                </div>
                <div className="grid gap-6 mb-6 md:grid-cols-12">
                  <div className="md:col-span-6">
                    <label
                      htmlFor={`additional_members.${index}.first_name`}
                      className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Vorname *
                    </label>
                    <input
                      {...register(`additional_members.${index}.first_name` as const)}
                      type="text"
                      id={`additional_members.${index}.first_name`}
                      className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                      placeholder="Vorname"
                    />
                    { errors.additional_members?.[index]?.first_name && <p className="text-red-500 mt-2">{errors.additional_members?.[index]?.first_name?.message}</p>}
                  </div>
                  <div className="md:col-span-6">
                    <label
                      htmlFor={`additional_members.${index}.last_name`}
                      className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Nachname *
                    </label>
                    <input
                      {...register(`additional_members.${index}.last_name` as const)}
                      type="text"
                      id={`additional_members.${index}.last_name`}
                      className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                      placeholder="Nachname"
                    />
                    { errors.additional_members?.[index]?.last_name && <p className="text-red-500 mt-2">{errors.additional_members?.[index]?.last_name?.message}</p>}
                  </div>
                  <div className="md:col-span-6">
                    <label
                      htmlFor={`additional_members.${index}.gender`}
                      className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Geschlecht *
                    </label>
                    <select
                      {...register(`additional_members.${index}.gender` as const)}
                      id={`additional_members.${index}.gender`}
                      className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                      defaultValue={""}
                    >
                      <option disabled value="">
                        Geschlecht wählen
                      </option>
                      <option value="m">männlich</option>
                      <option value="w">weiblich</option>
                      <option value="d">divers</option>
                    </select>
                    { errors.additional_members?.[index]?.gender && <p className="text-red-500 mt-2">{errors.additional_members?.[index]?.gender?.message}</p> }
                  </div>
                  <div className="md:col-span-6">
                    <label
                      htmlFor={`additional_members.${index}.birthday`}
                      className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Geburtstag *
                    </label>
                    <input
                      {...register(`additional_members.${index}.birthday` as const)}
                      type="date"
                      id={`additional_members.${index}.birthday`}
                      className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                    />
                    { errors.additional_members?.[index]?.birthday && <p className="text-red-500 mt-2">{errors.additional_members?.[index]?.birthday?.message}</p> }
                  </div>
                </div>
              </div>
            )
          })}
        {fields.length <= 6 && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm text-gray-500 text-center">Für einen Familienbeitritt können hier weitere Familienmitglieder hinzugefügt werden.</p>
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); append({first_name: "", last_name: "", gender: "" as "m"|"w"|"d", birthday: ""}, { shouldFocus: false }) }}
              className="w-full sm:w-fit flex justify-center text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center items-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
            >
              Weiteres Mitglied hinzufügen
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="rtl:rotate-180 w-6 h-6 ms-2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                />
              </svg>
            </button>
          </div>
        )}

        <div className="grid gap-6 mb-6 md:grid-cols-12 pt-4 mt-12">
          <p className="md:col-span-12">
            Hiermit beantrage ich die Mitgliedschaft im Schwimmverein Haren e. V.
            und erkläre, dass ich die{" "}
            <a
              href="/ueber-uns/satzung/"
              className="text-blue-600 hover:underline"
              target="_blank"
            >
              Satzung
            </a>{" "}
            anerkenne. Ich bin mit der Veröffentlichung von Fotos im Rahmen der
            Vereinsaktivitäten einverstanden (§22, §23 Kunsturhebergesetz). Die
            Veröffentlichung darf auch erfolgen, wenn ich selbst (oder Sohn/
            Tochter) abgebildet oder Teil eines Fotomotivs bin. Die Zustimmung ist
            jederzeit widerrufbar. Die Informationspflichten gemäß Artikel 13 und
            14 DSGVO habe ich gelesen und zur Kenntnis genommen.
          </p>
          <div className="md:col-span-12 flex flex-col items-center">
            <span className="mb-2 text-center">
              Unterschrift *<br />
              <span className="text-sm text-gray-500">(bei Minderjährigen ges. Vertreter)</span>
            </span>
            {getValues("signature_membership") ? (
              <div className="w-full max-w-2xl flex flex-col items-center">
                <img
                  src={getValues("signature_membership")}
                  alt="Unterschrift Mitgliedschaft"
                  className="border border-gray-300 rounded bg-white w-full max-w-2xl"
                />
                <button
                  type="button"
                  onClick={() => setSignatureModal("membership")}
                  className="mt-3 text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5"
                >
                  Neu unterschreiben
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSignatureModal("membership")}
                className="w-full max-w-2xl border-2 border-dashed border-gray-400 rounded-lg py-10 text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors"
              >
                Hier tippen zum Unterschreiben
              </button>
            )}
            { errors.signature_membership && <p className="text-red-500 mt-2">{errors.signature_membership?.message}</p> }
          </div>
        </div>
        <h2 className="text-lg font-bold mb-2 mt-10">
          Einzugsermächtigung / SEPA-Lastschriftmandat
        </h2>
        <div className="grid gap-6 mb-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <label
              htmlFor="IBAN"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              IBAN *
            </label>
            <ReactInputMask
              // mask options
              mask={"aa99 9999 9999 9999 9999 99"}
              alwaysShowMask={false}
              maskPlaceholder=''
              beforeMaskedStateChange={({nextState}) => {
                let {value} = nextState
                value = value.toUpperCase()
                setValue("iban", value)
                return {
                  ...nextState,
                  value
                }
              }}
              // input options
              {...register("iban", { onBlur: lookupBic })}
              type="text"
              id="IBAN"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="IBAN"
            />
            { errors.iban && <p className="text-red-500 mt-2">{errors.iban?.message}</p> }
          </div>
          <div className="md:col-span-4">
            <label
              htmlFor="bic"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              BIC *
            </label>
            <input
              {...register("bic")}
              type="text"
              id="bic"
              maxLength={11}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="BIC"
            />
            { errors.bic && <p className="text-red-500 mt-2">{errors.bic?.message}</p> }
          </div>
          <div className="md:col-span-12">
            <label
              htmlFor="account_owner"
              className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
            >
              Kontoinhaber *
            </label>
            <input
              {...register("account_owner")}
              type="text"
              id="account_owner"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Kontoinhaber"
            />
            { errors.account_owner && <p className="text-red-500 mt-2">{errors.account_owner?.message}</p> }
          </div>
          <p className="md:col-span-12">
            Schwimmverein Haren e.V., Tannenstraße 8, 26892 Kluse <br />
            Gläubiger-Identifikationsnummer: DE06ZZZ00000510857
          </p>
          <p className="md:col-span-12">
            <strong>SEPA-Lastschrift-Mandat</strong>
            <br />
            Ich ermächtige den Schwimmverein Haren e. V., Zahlungen von meinem
            Konto mittles Lastschrift einzuziehen. Zugleich weise ich mein
            Kreditinstitut an, die vom Schwimmverein Haren e.V. auf mein Konto
            gezogenen Lastschriften einzulösen. <br />
          </p>
          <div className="md:col-span-12">
            <strong>Hinweis: </strong>Ich kann innerhalb von acht Wochen,
            beginnend mit dem Belastungsdatum, die Erstattung des belasteten
            Betrages verlangen. Es gelten dabei die mit meinem Kreditinstitut
            vereinbarten Bedingungen.
          </div>
          <div className="md:col-span-12 flex flex-col items-center">
            <span className="mb-2 text-center">
              Unterschrift *<br />
              <span className="text-sm text-gray-500">(bei Minderjährigen ges. Vertreter)</span>
            </span>
            {getValues("signature_sepa") ? (
              <div className="w-full max-w-2xl flex flex-col items-center">
                <img
                  src={getValues("signature_sepa")}
                  alt="Unterschrift SEPA"
                  className="border border-gray-300 rounded bg-white w-full max-w-2xl"
                />
                <button
                  type="button"
                  onClick={() => setSignatureModal("sepa")}
                  className="mt-3 text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5"
                >
                  Neu unterschreiben
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSignatureModal("sepa")}
                className="w-full max-w-2xl border-2 border-dashed border-gray-400 rounded-lg py-10 text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors"
              >
                Hier tippen zum Unterschreiben
              </button>
            )}
            { errors.signature_sepa && <p className="text-red-500 mt-2">{errors.signature_sepa?.message}</p> }
          </div>
        </div>
        <div className="mb-6">
          <div className="flex items-start ">
            <div className="flex items-center h-5">
              <input
                {...register("check_privacy")}
                id="remember"
                type="checkbox"
                value=""
                className="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-3 focus:ring-blue-300"
              />
            </div>
            <label
              htmlFor="remember"
              className="ml-2 text-sm font-medium text-gray-900"
            >
              Ich habe die{" "}
              <a
                href="/datenschutzerklärung/"
                target="_blank"
                className="text-blue-600 hover:underline"
              >
                Datenschutzerklärung
              </a>{" "}
              des Schwimmvereins Haren e.V. gelesen und stimme der
              Weiterverarbeitung meiner Daten für die Anmeldung zu.
            </label>
          </div>
          {errors.check_privacy && <p className="text-red-500 mt-2">{errors.check_privacy?.message}</p> }
        </div>
        <div className="mb-6">
          <label
            htmlFor="notes"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Anmerkungen
          </label>
          <textarea
            {...register("notes")}
            id="notes"
            rows={3}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="Besondere Hinweise"
          />
          {errors.notes && <p className="text-red-500 mt-2">{errors.notes?.message}</p>}
        </div>
        <button
          disabled={isSubmitting}
          type="submit"
          className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm w-full px-5 py-2.5 text-center"
        >
          {isSubmitting ? "Lädt..." : "Abschicken"}
        </button>
        { errors.root && <p className="text-red-500 mt-2">{errors.root?.message}</p> }
      </form>

      <SignatureModal
        isOpen={signatureModal === "membership"}
        title="Unterschrift Mitgliedsantrag"
        initialData={membershipStrokesRef.current}
        onClose={() => setSignatureModal(null)}
        onConfirm={(dataUrl, strokes) => {
          membershipStrokesRef.current = strokes
          setValue("signature_membership", dataUrl, { shouldValidate: true })
          setSignatureModal(null)
        }}
      />
      <SignatureModal
        isOpen={signatureModal === "sepa"}
        title="Unterschrift SEPA-Lastschriftmandat"
        initialData={sepaStrokesRef.current}
        onClose={() => setSignatureModal(null)}
        onConfirm={(dataUrl, strokes) => {
          sepaStrokesRef.current = strokes
          setValue("signature_sepa", dataUrl, { shouldValidate: true })
          setSignatureModal(null)
        }}
      />
    </div>
  )
}

export default AnmeldungForm
