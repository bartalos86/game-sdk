import {
  DigitalAsset,
  fetchAllDigitalAssetByOwner,
  fetchDigitalAsset,
} from "@metaplex-foundation/mpl-token-metadata";
import { PublicKey } from "@metaplex-foundation/umi";
import { createDevnetUmi } from "src/base";

function isAssetFromGame(asset: DigitalAsset, gameAddress: PublicKey): boolean {
  const creators = asset.metadata.creators;
  if (!creators || creators.__option !== "Some") return false;
  return creators.value.some((creator) => creator.address === gameAddress && creator.verified === true);
}

export async function getAssetsByOwner(userAddress: PublicKey, gameAddress: PublicKey){
  const umi = createDevnetUmi();
  const assets = await fetchAllDigitalAssetByOwner(umi, userAddress);
  const results: DigitalAsset[] = [];
  for (const asset of assets) {
    if (isAssetFromGame(asset, gameAddress)) {
      results.push(asset);
    }
  }
  return results;
}


export async function getAssetsByOwnerWithMetadata(userAddress: PublicKey, gameAddress: PublicKey){
  const assets = await getAssetsByOwner(userAddress, gameAddress);
  const results = await Promise.all(
    assets.map(async asset => {
      if (!asset.metadata.uri) {
        return null;
      }

      const metadata = await fetch(asset.metadata.uri).then(r => r.json());
      return {
        mintAddress: asset.mint.publicKey,
        metadata: metadata ?? null,
      };
    })
  );

  // remove nulls
  return results.filter(Boolean);
}

export async function getAssetByMint(mintAddress: PublicKey): Promise<{
  mintAddress: PublicKey;
  metadata: Record<string, unknown>;
} | null> {
  const umi = createDevnetUmi();
  try {
    const asset = await fetchDigitalAsset(umi, mintAddress);
    if (!asset.metadata.uri) return null;
    const metadata = await fetch(asset.metadata.uri).then((r) => r.json());
    return {
      mintAddress: asset.mint.publicKey,
      metadata: metadata ?? {},
    };
  } catch {
    return null;
  }
}