import { ItemMetadata } from "../base/metadata";

import { createNoopSigner, createSignerFromKeypair, generateSigner, Keypair, percentAmount, PublicKey, signerIdentity } from '@metaplex-foundation/umi'
import { createNft } from '@metaplex-foundation/mpl-token-metadata'

import { createFeeTransferTransaction, fetchAssetCostToStore, uploadAssets } from "./irys";
import { createDevnetUmi } from "src/base";


/** Returns an unsigned SOL transfer transaction that pays for Irys storage (image + metadata). */
export async function createFileUploadFeeTransferTransaction(userAddress: PublicKey, gamePublicKey: PublicKey, item: ItemMetadata, imagePath: string) {
  const assetCost = await fetchAssetCostToStore(imagePath, item);
  return (await createFeeTransferTransaction(userAddress, gamePublicKey, assetCost));
}

/** Uploads image and metadata to Irys and returns the metadata URL, or null on failure. */
async function uploadAssetFiles(gamePrivateKey: Uint8Array, imagePath: string, metadata: ItemMetadata) {
  try {
    const manifestUrl = await uploadAssets(gamePrivateKey, imagePath, metadata)
    return manifestUrl;
  } catch (e){
    console.debug(e)
    return null;
  }
}

/** Builds and partially signs an NFT mint transaction (payer is a noop signer; user must sign and send). */
export async function createMintTransaction(item: ItemMetadata, imagePath: string, keypair: Keypair, userAddress: PublicKey) {
  const umi = createDevnetUmi()

  const mint = generateSigner(umi);
  const signer = createSignerFromKeypair(umi, keypair);
  umi.use(signerIdentity(signer))

  const payer = createNoopSigner(userAddress);

  item.gameAddress = keypair.publicKey;
  const manifestUrl = await uploadAssetFiles(keypair.secretKey, imagePath, item);

  if (!manifestUrl){
    return {error: "Data upload failed!"};
  }

  const metadataTransaction = await createNft(umi, {
    mint,
    name: item.name,
    uri: manifestUrl,
    sellerFeeBasisPoints: percentAmount(5.5),
    tokenOwner: payer.publicKey,
    payer: payer,
    authority: signer,
  })
  .setBlockhash(await umi.rpc.getLatestBlockhash())
  .setFeePayer(payer)
  .buildAndSign(umi);

  return metadataTransaction;
}
