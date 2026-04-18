export interface ItemAttribute {
  trait_type: string
  value: string
}

export interface ItemMetadata {
  id: string
  name: string
  image: string
  description: string
  gameAddress: string
  attributes: ItemAttribute[] | any
}

export interface SignedItemMetadata extends ItemMetadata {
  signature: string
}