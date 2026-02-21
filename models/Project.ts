import mongoose, { Schema, Document, Model } from 'mongoose';
import { IUser } from './User';

// --- Interfaces for more specific typing ---
interface IErc1155AssetItem {
  url: string;
  supply: number;
  mintedCount: number;
}

export interface IProject extends Document {
  projectName: string;
  creator: IUser['_id'];
  description?: string;
  nftName?: string;
  nftSymbol?: string;
  projectERC: '721' | '1155';
  twitter?: string;
  discord?: string;
  telegram?: string;
  launchedDate?: Date;
  thumbnail?: string;
  mintable: boolean;
  assets: {
    top?: string[];
    mid?: string[];
    bottom?: string[];
    items?: IErc1155AssetItem[];
  };
  mintedCombinations: string[]; // For tracking ERC721 uniqueness
  randomImagePoolCids?: string[];
  launched: boolean;
  contractAddress?: string;
  mintTime?: Date;
  projectSupply?: number;
  tokenAddress?: string;
  mintedCount: number; // Overall minted count
  price?: number; // Price in MATIC per NFT
  paymentReceiver?: string; // Wallet address for receiving mint funds
  createdAt: Date;
  updatedAt: Date;
}

// --- Mongoose Schemas ---
const Erc1155AssetItemSchema = new Schema({
  url: { type: String, required: true },
  supply: { type: Number, required: true },
  mintedCount: { type: Number, default: 0 }
}, { _id: false });

const ProjectSchema: Schema<IProject> = new Schema(
  {
    projectName: { type: String, required: true, trim: true },
    creator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, trim: true },
    nftName: { type: String, trim: true },
    nftSymbol: { type: String, trim: true },
    projectERC: { type: String, enum: ['721', '1155'], required: true },
    twitter: { type: String, trim: true },
    discord: { type: String, trim: true },
    telegram: { type: String, trim: true },
    launchedDate: { type: Date },
    thumbnail: { type: String },
    mintable: { type: Boolean, default: false },
    assets: {
      top: { type: [String], default: undefined },
      mid: { type: [String], default: undefined },
      bottom: { type: [String], default: undefined },
      items: { type: [Erc1155AssetItemSchema], default: undefined }
    },
    mintedCombinations: { type: [String], default: [] }, // For ERC721
    randomImagePoolCids: { type: [String], default: [] },
    launched: { type: Boolean, default: false },
    contractAddress: { type: String, trim: true },
    mintTime: { type: Date },
    projectSupply: { type: Number, default: 0 },
    tokenAddress: { type: String, trim: true },
    mintedCount: { type: Number, default: 0 },
    price: { type: Number, default: 0 }, // Price in MATIC per NFT
    paymentReceiver: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

const Project: Model<IProject> = mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);

export default Project;