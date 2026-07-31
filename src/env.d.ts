/// <reference types="astro/client" />

declare module "flowbite-typography" {
  import type { PluginCreator } from "tailwindcss/types/config"

  const flowbiteTypography: PluginCreator
  export default flowbiteTypography
}
