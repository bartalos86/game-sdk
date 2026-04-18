import { ItemMetadata } from "../base/metadata";

import { createNoopSigner, createSignerFromKeypair, generatedSignerIdentity, generateSigner, Keypair, percentAmount, PublicKey, Signer, signerIdentity, signerPayer, some, transactionBuilder } from '@metaplex-foundation/umi'
import {
  createNft,
  fetchAllDigitalAssetByOwner,
  mplTokenMetadata,
} from '@metaplex-foundation/mpl-token-metadata'
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'

import { createFeeTransferTransaction, fetchAssetCostToStore, uploadAssets } from "./irys";
import { createDevnetUmi, generateGameItemPda } from "src/base";


export async function createFileUploadFeeTransferTransaction(userAddress: PublicKey, gamePublicKey: PublicKey, item: ItemMetadata, imagePath: string) {
  // const arweaveManifest = await createArweaveManifestForAssets(imagePath);
  // const assetCost = await calculateTotalAssetCost(imagePath, item, arweaveManifest);
  const assetCost = await fetchAssetCostToStore(imagePath, item);
  console.log(assetCost)
  return (await createFeeTransferTransaction(userAddress, gamePublicKey, assetCost));
}

async function uploadAssetFiles(gamePrivateKey: Uint8Array, imagePath: string, metadata: ItemMetadata) {
  // const arweaveManifest = await createArweaveManifestForAssets(imagePath);
  try {
    // const [manifestUrl, imageUrl] =  await uploadData(txId, imagePath, metadata, arweaveManifest, "devnet");
    const manifestUrl = await uploadAssets(gamePrivateKey, imagePath, metadata)
    console.log(manifestUrl);
    return manifestUrl;
  } catch (e){
    console.debug(e)
    return null;
  }
}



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
