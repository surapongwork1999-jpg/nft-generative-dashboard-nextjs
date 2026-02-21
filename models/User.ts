import mongoose, { Schema, Document } from 'mongoose';

// Define the interface for the User document
export interface IUser extends Document {
  walletAddress: string;
  createdAt: Date;
  updatedAt: Date;
}

// Define the User schema
const UserSchema: Schema = new Schema(
  {
    walletAddress: {
      type: String,
      required: [true, 'Please provide a wallet address.'],
      unique: true, // Ensures no duplicate wallet addresses
      trim: true,
      lowercase: true, // Store addresses in lowercase for consistency
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

// To prevent model recompilation on hot-reloads in development
export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
