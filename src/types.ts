export type NavItem = {
  title: string
  href: string
  external?: boolean
  featured?: boolean
  subnav?: NavItem[]
}

export type NavItems = NavItem[]

export type SocialLinks = {
  facebook: string
  instagram: string
}

export type SingelAnkuendigung = {
  active: boolean
  title: string
  body: string
  href?: string
  externalLink?: boolean
}

export type AccordionItem = {
  title: string
  text: string
}

export type FileTypeIcon = "excel" | "pdf" | "word" | "zip" | "image"
