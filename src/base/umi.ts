import { mplTokenMetadata } from "@metaplex-foundation/mpl-token-metadata"
import { base58 } from "@metaplex-foundation/umi"
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults"

/** Creates a Umi instance connected to Solana devnet with the Metaplex token metadata plugin. */
export function createDevnetUmi() {
  return createUmi('https://api.devnet.solana.com').use(mplTokenMetadata())
}

/** Generates a fresh random keypair on devnet. */
export function generateNewKeyPair() {
  return createDevnetUmi().eddsa.generateKeypair()
}

/** Derives a keypair from a base58-encoded seed string. */
export function generateKeyPairFromSeed(seed: string){
  const seedDeserialized = base58.serialize(seed)
  return createDevnetUmi().eddsa.createKeypairFromSeed(seedDeserialized)
}
