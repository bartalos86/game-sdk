import { mplTokenMetadata } from "@metaplex-foundation/mpl-token-metadata";
import { PublicKey } from "@metaplex-foundation/umi";
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
import { MPL_TOKEN_METADATA_PROGRAM_ID } from '@metaplex-foundation/mpl-token-metadata';
import { publicKey as publicKeySerializer, string } from '@metaplex-foundation/umi/serializers';

/** Derives the Metaplex metadata PDA for a game item identified by name, game, and owner. */
export async function generateGameItemPda(itemName: string, gameAddress: PublicKey, userAddress: PublicKey) {
  const umi = createUmi('https://api.devnet.solana.com').use(mplTokenMetadata());

  const programAddress =  MPL_TOKEN_METADATA_PROGRAM_ID;
  const metadata = umi.eddsa.findPda(programAddress, [
    string({ size: 'variable' }).serialize(itemName),
    publicKeySerializer().serialize(gameAddress),
    publicKeySerializer().serialize(userAddress),
  ]);

  return {pda: metadata}
}
