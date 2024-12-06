import React, { useRef, useState, useEffect } from "react"
import SignaturePad from "react-signature-pad-wrapper"

type Props = {}

type Mitglied = {
  first_name: string
  last_name: string
  gender: string
  birthday: string
}

function AnmeldungForm({}: Props): React.JSX.Element {
  const signatureRef = useRef<SignaturePad>(null)
  const signatureSepaRef = useRef<SignaturePad>(null)

  function resetSignature() {
    if (signatureRef.current) {
      signatureRef.current.clear()
    }
  }

  function resetSignatureSepa() {
    if (signatureSepaRef.current) {
      signatureSepaRef.current.clear()
    }
  }

  const [weitereMitglieder, setWeitereMitglieder] = useState<Mitglied[]>([])

  function addEmptyWeiteresMitglied() {
    const emptyMitglied: Mitglied = {
      first_name: "",
      last_name: "",
      gender: "",
      birthday: "",
    }
    addWeiteresMitglied(emptyMitglied)
  }

  function addWeiteresMitglied(mitglied: Mitglied) {
    setWeitereMitglieder((prev) => [...prev, mitglied])
  }

  function handleAddWeiteresMitglied() {
    addEmptyWeiteresMitglied()
  }

  function removeWeitersMitglied(index: number) {
    setWeitereMitglieder((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <form>
      <h2 className="text-lg font-bold mb-2">Persönliche Daten</h2>
      <div className="grid gap-6 mb-6 md:grid-cols-12">
        <div className="md:col-span-6">
          <label className="hidden">
            Fülle dieses Feld nicht aus, wenn du ein Mensch bist:{" "}
            <input name="bot-field" />
          </label>
          <label
            htmlFor="first_name"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Vorname
          </label>
          <input
            type="text"
            id="first_name"
            name="first_name"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="Max"
            required
          />
        </div>
        <div className="md:col-span-6">
          <label
            htmlFor="last_name"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Nachname
          </label>
          <input
            type="text"
            id="last_name"
            name="last_name"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="Mustermann"
            required
          />
        </div>
        <div className="md:col-span-6">
          <label
            htmlFor="gender"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Geschlecht
          </label>
          <select
            id="gender"
            name="gender"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            required
            defaultValue={""}
          >
            <option disabled value="">
              Geschlecht wählen
            </option>
            <option value="m">männlich</option>
            <option value="w">weiblich</option>
            <option value="d">divers</option>
          </select>
        </div>
        <div className="md:col-span-6">
          <label
            htmlFor="birthday"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Geburtstag
          </label>
          <input
            type="date"
            name="birthday"
            id="birthday"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            required
          />
        </div>
      </div>
      <h2 className="text-lg font-bold mb-2 mt-5">Adresse</h2>
      <div className="grid gap-6 mb-6 md:grid-cols-12">
        <div className="md:col-span-12">
          <label
            htmlFor="street"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Straße und Hausnummer
          </label>
          <input
            type="text"
            id="street"
            name="street"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="Musterstraße 1"
            required
          />
        </div>
        <div className="md:col-span-6">
          <label
            htmlFor="zip"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            PLZ
          </label>
          <input
            type="text"
            name="zip"
            pattern="^[1-9]\d{4}$"
            id="zip"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="49733"
            required
          />
        </div>
        <div className="md:col-span-6">
          <label
            htmlFor="city"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Ort
          </label>
          <input
            type="text"
            name="city"
            id="city"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="Haren"
            required
          />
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
            type="tel"
            name="telephone"
            id="telephone"
            pattern="[0-9]*\/*(\+49)*[ ]*(\([0-9]+\))*([ ]*(-|–)*[ ]*[0-9]+)*"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="05932 1234"
            required
          />
        </div>
        <div className="md:col-span-6">
          <label
            htmlFor="mobile"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Mobil
          </label>
          <input
            type="tel"
            name="mobile"
            id="mobile"
            pattern="[0-9]*\/*(\+49)*[ ]*(\([0-9]+\))*([ ]*(-|–)*[ ]*[0-9]+)*"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="0157 1234"
            required
          />
        </div>
        <div className="md:col-span-12">
          <label
            htmlFor="email"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            E-Mail-Adresse
          </label>
          <input
            type="email"
            id="email"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="max.mustermann@googlemail.com"
            required
          />
        </div>
      </div>
      {weitereMitglieder.length > 0 && (
        <h2 className="text-lg font-bold mb-2">Weitere Mitglieder</h2>
      )}
      {weitereMitglieder &&
        weitereMitglieder.map((mitglied, index) => {
          return (
            <div key={index}>
              <div className="flex justify-between items-center">
                <h3 className="font-bold mb-2">Mitglied {index + 2}</h3>
                <button
                  type="button"
                  onClick={() => removeWeitersMitglied(index)}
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
                  <label className="hidden">
                    Fülle dieses Feld nicht aus, wenn du ein Mensch bist:{" "}
                    <input name="bot-field" />
                  </label>
                  <label
                    htmlFor="first_name"
                    className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                  >
                    Vorname
                  </label>
                  <input
                    type="text"
                    id="first_name"
                    name="first_name"
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                    placeholder="Max"
                    required
                  />
                </div>
                <div className="md:col-span-6">
                  <label
                    htmlFor="last_name"
                    className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                  >
                    Nachname
                  </label>
                  <input
                    type="text"
                    id="last_name"
                    name="last_name"
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                    placeholder="Mustermann"
                    required
                  />
                </div>
                <div className="md:col-span-6">
                  <label
                    htmlFor="gender"
                    className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                  >
                    Geschlecht
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                    required
                    defaultValue={""}
                  >
                    <option disabled value="">
                      Geschlecht wählen
                    </option>
                    <option value="m">männlich</option>
                    <option value="w">weiblich</option>
                    <option value="d">divers</option>
                  </select>
                </div>
                <div className="md:col-span-6">
                  <label
                    htmlFor="birthday"
                    className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
                  >
                    Geburtstag
                  </label>
                  <input
                    type="date"
                    name="birthday"
                    id="birthday"
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                    required
                  />
                </div>
              </div>
            </div>
          )
        })}
      {weitereMitglieder.length <= 6 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleAddWeiteresMitglied}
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
          <div className="w-full border border-black max-w-2xl">
            <SignaturePad
              ref={signatureRef}
              height={200}
              redrawOnResize={true}
            />
          </div>
          <span className="md:col-span-12">
            Unterschrift (bei Minderjährigen ges. Vertreter)
          </span>
          <button
            type="button"
            onClick={resetSignature}
            className="mt-4 text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5 me-2 mb-2 dark:bg-gray-800 dark:hover:bg-gray-700 dark:focus:ring-gray-700 dark:border-gray-700"
          >
            Unterschrift zurücksetzen
          </button>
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
            IBAN
          </label>
          <input
            type="text"
            id="IBAN"
            name="IBAN"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="DE02120300000000202051"
            required
          />
        </div>
        <div className="md:col-span-4">
          <label
            htmlFor="bic"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            BIC
          </label>
          <input
            type="text"
            name="bic"
            pattern="[A-Z]{6,6}[A-Z2-9][A-NP-Z0-9]([A-Z0-9]{3,3}){0,1}"
            id="bic"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="GENODEF1LTH"
            required
          />
        </div>
        <div className="md:col-span-12">
          <label
            htmlFor="account_owner"
            className="block mb-2 text-md md:text-sm font-medium text-gray-900 dark:text-white"
          >
            Kontoinhaber
          </label>
          <input
            type="text"
            name="account_owner"
            id="account_owner"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-md md:text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="Max Mustermann"
            required
          />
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
          <div className="w-full border border-black max-w-2xl">
            <SignaturePad
              ref={signatureSepaRef}
              height={200}
              redrawOnResize={true}
            />
          </div>
          <span className="md:col-span-12">
            Unterschrift (bei Minderjährigen ges. Vertreter)
          </span>
          <button
            type="button"
            onClick={resetSignatureSepa}
            className="mt-4 text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5 me-2 mb-2 dark:bg-gray-800 dark:hover:bg-gray-700 dark:focus:ring-gray-700 dark:border-gray-700"
          >
            Unterschrift zurücksetzen
          </button>
        </div>
      </div>
      <div className="flex items-start mb-6">
        <div className="flex items-center h-5">
          <input
            id="remember"
            type="checkbox"
            value=""
            className="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-3 focus:ring-blue-300"
            required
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
      <button
        type="submit"
        className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm w-full px-5 py-2.5 text-center"
      >
        Abschicken
      </button>
    </form>
  )
}

export default AnmeldungForm
