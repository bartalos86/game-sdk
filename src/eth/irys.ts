// eth-sdk/src/items/irys.ts
import { Uploader } from "@irys/upload";
import Ethereum from "@irys/upload-ethereum";
import fs from "fs";
import { ItemMetadata } from "../base/metadata";

const DEFAULT_ETH_RPC = "https://ethereum-sepolia.gateway.tatum.io";
const IRYS_GATEWAY_BASE_URL = "https://gateway.irys.xyz";

function isPositiveIrysAmount(amount: { toString(): string }): boolean {
  return BigInt(amount.toString()) > BigInt(0);
}

export async function getIrysUploader(
  irysPrivateKey: `0x${string}`,
  rpcUrl: string = DEFAULT_ETH_RPC
) {
  return Uploader(Ethereum)
    .withWallet(irysPrivateKey)
    .withRpc(rpcUrl)
    .devnet();
}

export async function fetchAssetCostToStore(
  imagePath: string,
  metadata: ItemMetadata,
  irysPrivateKey: `0x${string}`,
  rpcUrl?: string
) {
  const irys = await getIrysUploader(irysPrivateKey, rpcUrl);
  const { size } = await fs.promises.stat(imagePath);
  const json = JSON.stringify(metadata);
  const metadataSize = Buffer.byteLength(json, "utf8");
  const price = await irys.getPrice(size + metadataSize);
  return price.multipliedBy(1.2);
}

export async function uploadAssets(
  imagePath: string,
  metadata: ItemMetadata,
  irysPrivateKey: `0x${string}`,
  rpcUrl?: string
) {
  const imageUri = await uploadImageAsset(imagePath, irysPrivateKey, rpcUrl);
  return uploadMetadataAsset(
    {
      ...metadata,
      image: imageUri,
    },
    irysPrivateKey,
    rpcUrl
  );
}

export async function uploadImageAsset(
  imagePath: string,
  irysPrivateKey: `0x${string}`,
  rpcUrl?: string
): Promise<string> {
  const irys = await getIrysUploader(irysPrivateKey, rpcUrl);
  const { size } = await fs.promises.stat(imagePath);
  const imagePrice = await irys.getPrice(size);
  if (isPositiveIrysAmount(imagePrice)) {
    await irys.fund(imagePrice);
  }
  const { id: imageId } = await irys.uploadFile(imagePath);
  return `${IRYS_GATEWAY_BASE_URL}/${imageId}`;
}

export async function uploadMetadataAsset(
  metadata: ItemMetadata,
  irysPrivateKey: `0x${string}`,
  rpcUrl?: string
): Promise<string> {
  const irys = await getIrysUploader(irysPrivateKey, rpcUrl);
  const { id, ...rest } = metadata;
  const metadataJson = JSON.stringify(rest);
  const metadataPrice = await irys.getPrice(Buffer.byteLength(metadataJson, "utf8"));
  if (isPositiveIrysAmount(metadataPrice)) {
    await irys.fund(metadataPrice);
  }
  const { id: metadataId } = await irys.upload(metadataJson, {
    tags: [{ name: "Content-Type", value: "application/json" }],
  });
  return `${IRYS_GATEWAY_BASE_URL}/${metadataId}`;
}