import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/utils/dbConnect';

export async function GET() {
  try {
    await dbConnect();
    const connectionState = mongoose.connection.readyState;

    let statusMessage = 'Unknown connection state';
    switch (connectionState) {
      case 0:
        statusMessage = 'Disconnected';
        break;
      case 1:
        statusMessage = 'Connected';
        break;
      case 2:
        statusMessage = 'Connecting';
        break;
      case 3:
        statusMessage = 'Disconnecting';
        break;
    }

    return NextResponse.json({
      message: 'Successfully connected to MongoDB!',
      status: statusMessage,
      readyState: connectionState,
    });

  } catch (error) {
    console.error('Database connection error:', error);
    return NextResponse.json(
      { 
        message: 'Failed to connect to MongoDB.',
        error: (error as Error).message 
      },
      { status: 500 }
    );
  }
}
