import { NextResponse } from 'next/server';
import dbConnect from '@/utils/dbConnect';
import Transaction from '@/models/Transaction';

export async function GET(request: Request) {
  try {
    await dbConnect();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const salesData = await Transaction.aggregate([
      {
        $match: {
          status: 'success',
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          totalSales: { $sum: "$amount" },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Fill in missing dates with 0 sales
    const result = [];
    for (let i = 0; i <= 7; i++) { // 7 days + current day
      const date = new Date(sevenDaysAgo);
      date.setDate(sevenDaysAgo.getDate() + i);
      const dateString = date.toISOString().split('T')[0];
      const found = salesData.find((d) => d._id === dateString);
      result.push({ date: dateString, totalSales: found ? found.totalSales : 0 });
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error("Failed to fetch sales data:", error);
    return NextResponse.json(
      { message: "Failed to fetch sales data." },
      { status: 500 }
    );
  }
}
