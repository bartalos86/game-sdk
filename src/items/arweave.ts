// // import * as anchor from '@project-serum/anchor';
// // import { PublicKey } from '@solana/web3.js';
// import * as anchor from '@project-serum/anchor';
// import FormData from 'form-data';
// import fs from 'fs';
// import path from 'path';
// // import log from 'loglevel';
// import fetch from 'node-fetch';
// import { stat } from 'fs/promises';
// import { calculate } from '@metaplex/arweave-cost';
// import { ARWEAVE_PAYMENT_WALLET } from '../utils/constants';
// import { fromWeb3JsLegacyTransaction, fromWeb3JsTransaction, toWeb3JsPublicKey } from '@metaplex-foundation/umi-web3js-adapters';
// import { ItemMetada } from '../base/metadata';
// import { PublicKey } from '@metaplex-foundation/umi';
// // import { sendTransactionWithRetryWithKeypair } from '../transactions';

// const ARWEAVE_UPLOAD_ENDPOINT =
//   'https://us-central1-metaplex-studios.cloudfunctions.net/uploadFile';


// export type TArweaveManifest =
//   {
//     manifest: string;
//     version: string;
//     paths: { id: string, ext: string }[];
//     index: {
//       path: string;
//     };
//   }

// async function fetchAssetCostToStore(fileSizes: number[]) {
//   const result = await calculate(fileSizes);
//   console.debug('Arweave cost estimates:', result);
//   console.debug('Refresh')
//   return Math.ceil(result.solana * anchor.web3.LAMPORTS_PER_SOL);
// }

// async function upload(data: FormData, manifest: TArweaveManifest, index: string) {
//   const manifestResponse = await fetch(ARWEAVE_UPLOAD_ENDPOINT, {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/x.arweave-manifest+json"
//     },
//     body: JSON.stringify(manifest)
//   });

//   console.debug(manifestResponse);

//   console.debug(`trying to upload image ${index}: ${manifest.index}`);
//   return await (
//     await fetch(ARWEAVE_UPLOAD_ENDPOINT, {
//       method: 'POST',
//       // @ts-ignore
//       body: data,
//     })
//   ).json();
// }




// // OWN FUNCTIONS

// async function createArweaveManifes(filenames: string[]): Promise<TArweaveManifest> {
//   const paths = {};

//   for (const name of filenames) {
//     paths[name] = {
//       id: 'artestaC_testsEaEmAGFtestEGtestmMGmgMGAV438',
//       ext: path.extname(name).replace('.', ''),
//     };
//   }

//   const manifest = {
//     manifest: 'arweave/paths',
//     version: '0.1.0',
//     paths,
//     index: {
//       path: 'metadata.json',
//     },
//   };

//   return manifest as TArweaveManifest;
// }

// function estimateManifestSize(manifest: TArweaveManifest) {
//   const data = Buffer.from(JSON.stringify(manifest), 'utf8');
//   console.debug('Estimated manifest size:', data.length);
//   return data.length;
// }

// export async function createArweaveManifestForAssets(imagePath: string){
//   const imageExt = path.extname(imagePath);
//   const imageBasePath = path.basename(imagePath, imageExt);
//   const imageName = `${imageBasePath}${imageExt}`

//    return await createArweaveManifes([
//     imageName,
//     'metadata.json',
//   ]);
// }

// export async function calculateTotalAssetCost(imagePath: string, metadata: ItemMetada, arweaveManifest: TArweaveManifest) {

//   const fsStat = await stat(imagePath);

//   const metadataBuffer = Buffer.from(JSON.stringify(metadata), 'utf8');

//   const estimatedManifestSize = estimateManifestSize(arweaveManifest);

//   const storageCost = await fetchAssetCostToStore([
//     fsStat.size,
//     metadataBuffer.length,
//     estimatedManifestSize,
//   ]);

//   return storageCost;
// }

// export async function createFeeTransferTransaction(userPublicKey: PublicKey, storageCost: number, network = 'devnet') {
//   const connection = new anchor.web3.Connection(anchor.web3.clusterApiUrl(network as anchor.web3.Cluster));

//     const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
//     const transaction = new anchor.web3.Transaction(
//       {
//         feePayer: toWeb3JsPublicKey(userPublicKey),
//         blockhash: blockhash,
//         lastValidBlockHeight: lastValidBlockHeight,
//       }
//     ).add(
//       anchor.web3.SystemProgram.transfer({
//         fromPubkey: toWeb3JsPublicKey(userPublicKey),
//         toPubkey: ARWEAVE_PAYMENT_WALLET,
//         lamports: storageCost,
//       }));

//   return fromWeb3JsLegacyTransaction(transaction)
// }

// export async function uploadData(txId: string, imagePath: string, metadata: ItemMetada, arweaveManifest: TArweaveManifest, network: 'mainnet' | 'devnet' | 'testnet') {
//   const imageExt = path.extname(imagePath);
//   const imageBasePath = path.basename(imagePath, imageExt);

//   const metadataBuffer = Buffer.from(JSON.stringify(metadata), 'utf8');

//   const data = new FormData();
//   data.append('transaction', txId);
//   data.append('env', network);
//   data.append('file[]', fs.createReadStream(imagePath), {
//     filename: `${imageBasePath}${imageExt}`,
//     contentType: `image/${imageExt.replace('.', '')}`,
//   });

//   data.append('file[]', metadataBuffer, 'metadata.json');

//   const result = await upload(data, arweaveManifest, imageBasePath);

//   const metadataFile = result.messages?.find(
//     m => m.filename === 'manifest.json',
//   );
//   const imageFile = result.messages?.find(
//     m => m.filename === `${imageBasePath}${imageExt}`,
//   );

//   if (metadataFile?.transactionId) {
//     const link = `https://arweave.net/${metadataFile.transactionId}`;
//     const imageLink = `https://arweave.net/${imageFile.transactionId}?ext=${imageExt.replace('.', '')}`;

//     console.debug(`File uploaded: ${link}`);

//     return [link, imageLink];
//   } else {
//     // @todo improve
//     throw new Error(`No transaction ID for upload: ${imageBasePath}`);
//   }
// }


// // export async function arweaveUpload(
// //   userPublicKey: PublicKey,
// //   image,
// //   manifestBuffer, // TODO rename metadataBuffer
// //   manifest, // TODO rename metadata
// //   index,
// // ) {
// //   const imageExt = path.extname(image);
// //   const fsStat = await stat(image);
// //   const estimatedManifestSize = estimateManifestSize([
// //     `${index}${imageExt}`,
// //     'metadata.json',
// //   ]);
// //   const storageCost = await fetchAssetCostToStore([
// //     fsStat.size,
// //     manifestBuffer.length,
// //     estimatedManifestSize,
// //   ]);
// //   // log.debug(`lamport cost to store ${image}: ${storageCost}`);

// //   const instructions = [
// //     anchor.web3.SystemProgram.transfer({
// //       fromPubkey: userPublicKey,
// //       toPubkey: ARWEAVE_PAYMENT_WALLET,
// //       lamports: storageCost,
// //     }),
// //   ];

// //   // const tx = await sendTransactionWithRetryWithKeypair(
// //   //   anchorProgram.provider.connection,
// //   //   walletKeyPair,
// //   //   instructions,
// //   //   [],
// //   //   'confirmed',
// //   // );
// //   console.debug(`solana transaction for arweave payment:`, tx);

// //   const data = new FormData();
// //   data.append('transaction', tx['txid']);
// //   data.append('env', env);
// //   data.append('file[]', fs.createReadStream(image), {
// //     filename: `${index}${imageExt}`,
// //     contentType: `image/${imageExt.replace('.', '')}`,
// //   });
// //   data.append('file[]', manifestBuffer, 'metadata.json');

// //   const result = await upload(data, manifest, index);

// //   const metadataFile = result.messages?.find(
// //     m => m.filename === 'manifest.json',
// //   );
// //   const imageFile = result.messages?.find(
// //     m => m.filename === `${index}${imageExt}`,
// //   );
// //   if (metadataFile?.transactionId) {
// //     const link = `https://arweave.net/${metadataFile.transactionId}`;
// //     const imageLink = `https://arweave.net/${imageFile.transactionId
// //       }?ext=${imageExt.replace('.', '')}`;
// //     console.debug(`File uploaded: ${link}`);
// //     return [link, imageLink];
// //   } else {
// //     // @todo improve
// //     throw new Error(`No transaction ID for upload: ${index}`);
// //   }
// // }
