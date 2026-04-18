import { Address, Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { randomBytes } from "node:crypto";
import { ItemMetadata } from "../base/metadata";
import { fetchAssetCostToStore } from "./irys";

/**
 * Returns the transaction parameters for a transfer of ETH from the user to the
 * Irys funding wallet. The transaction itself is sent in the frontend (user signs
 * with their wallet). See game-sdk/examples/eth-fee-transfer-frontend.example.ts
 *
 * Flow: 1) get params from this function → 2) sendTransaction(params) in frontend
 * → 3) after confirmation, call createMintTransaction(...)
 */
export async function createFileUploadFeeTransferTransaction(params: {
  item: ItemMetadata;
  imagePath: string;
  recipient: Address;
  irysPrivateKey: `0x${string}`;
  rpcUrl?: string;
}) {
  const { item, imagePath, recipient, irysPrivateKey, rpcUrl } = params;
  const cost = await fetchAssetCostToStore(imagePath, item, irysPrivateKey, rpcUrl);
  const valueWei = BigInt(cost.toString());
  return {
    to: recipient,
    value: valueWei,
  };
}

export const GAME_ITEM_NFT_ABI = [
  {
    name: "mintWithSignature",
    type: "function",
    inputs: [
      { name: "gameAuthority", type: "address" },
      { name: "to", type: "address" },
      { name: "tokenUri", type: "string" },
      { name: "nonce", type: "uint256" },
      { name: "signature", type: "bytes" },
    ],
    outputs: [{ type: "uint256" }],
    stateMutability: "nonpayable",
  },
] as const;

export type MintAuthorization = {
  gameAuthority: Address;
  to: Address;
  tokenUri: string;
  nonce: bigint;
  signature: Hex;
};

export function metadataToDataUri(metadata: ItemMetadata): string {
  const json = JSON.stringify(metadata);
  const base64 = Buffer.from(json, "utf8").toString("base64");
  return `data:application/json;base64,${base64}`;
}

export function createNonce(): bigint {
  const bytes = randomBytes(16);
  let hex = "0x";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return BigInt(hex);
}

export async function createMintAuthorization(params: {
  contractAddress: Address;
  gameAuthorityPrivateKey: Hex;
  toAddress: Address;
  metadata: ItemMetadata;
  chainId: number;
  nonce?: bigint;
}): Promise<MintAuthorization> {
  const {
    contractAddress,
    gameAuthorityPrivateKey,
    toAddress,
    metadata,
    chainId,
  } = params;

  const account = privateKeyToAccount(gameAuthorityPrivateKey);
  const nonce = params.nonce ?? createNonce();
  const tokenUri = metadataToDataUri({
    ...metadata,
    gameAddress: account.address,
  });

  const signature = await (account as any).signTypedData({
    domain: {
      name: "GameItemNFT",
      version: "1",
      chainId,
      verifyingContract: contractAddress,
    },
    primaryType: "Mint",
    types: {
      Mint: [
        { name: "gameAuthority", type: "address" },
        { name: "to", type: "address" },
        { name: "uri", type: "string" },
        { name: "amount", type: "uint256" },
        { name: "nonce", type: "uint256" },
      ],
    },
    message: {
      gameAuthority: account.address,
      to: toAddress,
      uri: tokenUri,
      amount: 1n,
      nonce,
    },
  });

  return {
    gameAuthority: account.address,
    to: toAddress,
    tokenUri,
    nonce,
    signature,
  };
}

/**
 * Estimate Irys storage cost for the image + metadata.
 * Mirrors createFileUploadFeeTransferTransaction on the Solana side.
 * On Ethereum the Irys funding happens inside uploadAssets rather than as a
 * separate on-chain transfer, so only the cost estimate is returned here.
 */
export async function estimateUploadCost(
  imagePath: string,
  item: ItemMetadata,
  irysPrivateKey: `0x${string}`,
  rpcUrl?: string
) {
  return fetchAssetCostToStore(imagePath, item, irysPrivateKey, rpcUrl);
}