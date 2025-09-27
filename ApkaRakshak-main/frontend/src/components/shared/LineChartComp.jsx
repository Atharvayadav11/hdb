"use client";

import { TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import axios from "axios";
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export const description = "A multiple line chart";

const chartData = [
  { month: "January", year2023: 135, year2024: 188 },
  { month: "February", year2023: 181, year2024: 148 },
  { month: "March", year2023: 165, year2024: 153 },
  { month: "April", year2023: 158, year2024: 147 },
  { month: "May", year2023: 157, year2024: 177 },
  { month: "June", year2023: 152, year2024: 164 },
  { month: "July", year2023: 167, year2024: 172 },
  { month: "August", year2023: 180, year2024: 147 },
  { month: "September", year2023: 168, year2024: 162 },
  { month: "October", year2023: 174, year2024: 176 },
  { month: "November", year2023: 168, year2024: 174 },
  { month: "December", year2023: 162, year2024: 150 },
];



const chartConfig = {
  year2023: {
    label: "2023",
    color: "hsl(var(--chart-1))",
  },
  year2024: {
    label: "2024",
    color: "hsl(var(--chart-2))",
  },
};

export function LineChartComp() {
  const [data, setData] = useState(chartData); // Use static data
  
  // Debug: Log the data to console
  console.log('Chart data:', data);
  
  // Optional: Keep API call for future use, but use static data as primary
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('http://localhost:3001/api/firs/lastTwoYears');
        if (response.data && response.data.length > 0) {
          setData(response.data);
        }
      } catch (err) {
        console.log('API not available, using static data:', err.message);
        // Keep using static data
      }
    };

    fetchData();
  }, []);


  return (
    <Card>
      <CardHeader>
        <CardTitle>Crime Statistics Comparison</CardTitle>
        <CardDescription>Monthly crime data comparison between 2023 and 2024</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <LineChart
            data={data}
            width={500}
            height={300}
            margin={{
              left: 12,
              right: 12,
              top: 12,
              bottom: 12,
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Line
              dataKey="year2023"
              type="monotone"
              stroke="#8884d8"
              strokeWidth={2}
              dot={false}
              name="2023"
            />
            <Line
              dataKey="year2024"
              type="monotone"
              stroke="#82ca9d"
              strokeWidth={2}
              dot={false}
              name="2024"
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
      
    </Card>
  );
}
