import { Uploader } from "@irys/upload";
import Solana from "@irys/upload-solana";
import { ItemMetadata } from "../base/metadata";
import fs from 'fs';
import * as anchor from '@project-serum/anchor';
import { fromWeb3JsLegacyTransaction, toWeb3JsPublicKey } from "@metaplex-foundation/umi-web3js-adapters";
import { publicKey, PublicKey } from "@metaplex-foundation/umi";
import type BigNumber from "bignumber.js";


export const IRYS_WALLET_ADDRESS = publicKey("9iRs6YUVgyFWeNceySEFhE9EYrvxVhWhaTrGVpRFgdsD")
const IRYS_PRIVATE_KEY = [249,212,160,128,61,218,229,8,45,207,181,107,39,241,95,80,3,111,148,99,186,63,127,42,242,8,83,177,20,222,237,109,129,122,108,13,59,26,180,100,151,225,152,11,212,167,145,225,31,145,239,1,0,150,213,23,93,64,63,106,213,188,99,40]

/** Returns an Irys uploader authenticated with the given Solana keypair (devnet). */
export const getIrysUploader = async (gamePrivateKey: Uint8Array) => {
  return Uploader(Solana).withWallet(gamePrivateKey).withRpc("https://api.devnet.solana.com").devnet();
};

/** Builds an unsigned SOL transfer transaction from the user to the game wallet to cover Irys storage fees. */
export async function createFeeTransferTransaction(userPublicKey: PublicKey, gamePublicKey: PublicKey, storageCost: BigNumber, network = 'devnet') {
  const connection = new anchor.web3.Connection(anchor.web3.clusterApiUrl(network as anchor.web3.Cluster));
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  const transaction = new anchor.web3.Transaction({
    feePayer: toWeb3JsPublicKey(userPublicKey),
    blockhash,
    lastValidBlockHeight,
  }).add(
    anchor.web3.SystemProgram.transfer({
      fromPubkey: toWeb3JsPublicKey(userPublicKey),
      toPubkey: toWeb3JsPublicKey(gamePublicKey),
      lamports: Math.ceil(storageCost.toNumber()),
    })
  );

  return fromWeb3JsLegacyTransaction(transaction)
}

/** Returns a detailed cost breakdown for uploading an image and metadata JSON to Irys (with a 1.2× buffer by default). */
export async function estimateIrysUploadCost(
  imagePath: string,
  metadata: ItemMetadata,
  options?: { gamePrivateKey?: Uint8Array; multiplier?: number }
) {
  const irys = await getIrysUploader(options?.gamePrivateKey ?? new Uint8Array(IRYS_PRIVATE_KEY));
  const { size: imageBytes } = await fs.promises.stat(imagePath);
  const metadataJson = JSON.stringify(metadata);
  const metadataBytes = Buffer.byteLength(metadataJson, "utf8");
  const totalBytes = imageBytes + metadataBytes;

  const [imagePrice, metadataPrice, combinedPrice] = await Promise.all([
    irys.getPrice(imageBytes),
    irys.getPrice(metadataBytes),
    irys.getPrice(totalBytes),
  ]);

  const multiplier = options?.multiplier ?? 1.2;
  const bufferedCombinedPrice = combinedPrice.multipliedBy(multiplier);

  return {
    imageBytes,
    metadataBytes,
    totalBytes,
    imagePrice,
    metadataPrice,
    combinedPrice,
    bufferedCombinedPrice,
    multiplier,
  };
}

/** Returns the buffered Irys storage cost (lamports) for the given image + metadata. */
export async function fetchAssetCostToStore(imagePath: string, metadata: ItemMetadata) {
  const estimate = await estimateIrysUploadCost(imagePath, metadata);
  return estimate.bufferedCombinedPrice;
}

/** Uploads image and metadata JSON to Irys (devnet) and returns the metadata gateway URL. */
export async function uploadAssets(gamePrivateKey: Uint8Array, imagePath: string, metadata: ItemMetadata){
  const irys = await getIrysUploader(gamePrivateKey);

  const { size } = await fs.promises.stat(imagePath);
  const price = await irys.getPrice(size);
  await irys.fund(price);

  const { id: imageId } = await irys.uploadFile(imagePath);
  const imageUrl = `https://gateway.irys.xyz/${imageId}`;
  metadata.image = imageUrl;
  const {id, ...others} = metadata;
  const metadataJson = JSON.stringify(others);
  const metadataSize = Buffer.byteLength(metadataJson, "utf8");
  const metadataPrice = await irys.getPrice(metadataSize);
  await irys.fund(metadataPrice);

  const { id: metadataId } = await irys.upload(metadataJson, {tags: [{ name: "Content-Type", value: "application/json" }]});
  return `https://gateway.irys.xyz/${metadataId}`;
}
