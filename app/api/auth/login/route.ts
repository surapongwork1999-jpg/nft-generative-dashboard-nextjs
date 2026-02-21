import { NextResponse } from 'next/server';
import dbConnect from '@/utils/dbConnect';
import User from '@/models/User';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    await dbConnect();

    const { walletAddress } = await request.json();

    if (!walletAddress || typeof walletAddress !== 'string') {
      return NextResponse.json(
        { message: 'Invalid wallet address provided.' },
        { status: 400 }
      );
    }

    // Find a user with the given wallet address or create a new one if not found.
    // This is an "upsert" operation.
    const user = await User.findOneAndUpdate(
      { walletAddress: walletAddress.toLowerCase() }, // find a document with this filter
      { $setOnInsert: { walletAddress: walletAddress.toLowerCase() } }, // document to insert when nothing is found
      {
        upsert: true, // insert the document if it does not exist
        new: true, // return the new document if one is created
        runValidators: true, // runs validation on the inserted document
      }
    );

    return NextResponse.json({
      message: 'User login successful',
      user
    });

  } catch (error) {
    console.error('Login API error:', error);
    const message = error instanceof Error ? error.message : 'An error occurred on the server.';
    return NextResponse.json({ message }, { status: 500 });
  }
}
