import { Transaction, Umi } from "@metaplex-foundation/umi";
import { base64 } from "@metaplex-foundation/umi/serializers";

/** Serializes a Umi transaction to a base64 string for wire transfer. */
export function serializeTransaction(umi: Umi, transaction: Transaction) {
  const serializedTx = umi.transactions.serialize(transaction);
  const serializedTransactionAsString = base64.deserialize(serializedTx)[0];

  return serializedTransactionAsString;
}

/** Deserializes a base64-encoded transaction string back to a Umi Transaction. */
export function deserializeTransaction(umi: Umi, encodedTransaction: string){
  const deserializedTxAsU8 = base64.serialize(encodedTransaction);
  const deserializedTx = umi.transactions.deserialize(deserializedTxAsU8)
  return deserializedTx
}
