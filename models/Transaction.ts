import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from './User';
import { IProject } from './Project';

export interface ITransaction extends Document {
  transactionID?: number; // Optional, if you want a separate numeric ID
  userID: IUser['_id'];
  projectID: IProject['_id'];
  transactionAddress: string; // Address involved in the transaction
  status: 'success' | 'failed';
  amount: number; // Amount of NFT minted/sold in this transaction
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema: Schema = new Schema(
  {
    transactionID: { type: Number, unique: true, sparse: true }, // Optional, can be auto-incremented or set manually
    userID: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    projectID: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    transactionAddress: { type: String, required: true, trim: true },
    status: { type: String, enum: ['success', 'failed'], required: true },
    amount: { type: Number, required: true, default: 1 }, // Default to 1 NFT per transaction
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  }
);

export default mongoose.models.Transaction || mongoose.model<ITransaction>('Transaction', TransactionSchema);
