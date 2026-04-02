/**
 * EnergyChart — renders actual vs predictive energy delivery over time
 * using react-native-chart-kit's LineChart.
 */
import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Colors } from '../theme/colors';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_WIDTH = SCREEN_WIDTH - 32;
const CHART_HEIGHT = 220;

interface Props {
  actualData: number[];
  predictiveData: number[];
  timeLabels: string[];
}

/**
 * Downsample arrays to at most `maxPoints` entries so the chart stays readable.
 * Keeps first, last, and evenly spaced intermediate points.
 */
function downsample<T>(arr: T[], maxPoints: number): T[] {
  if (arr.length <= maxPoints) return arr;
  const result: T[] = [];
  const step = (arr.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    result.push(arr[Math.round(i * step)]);
  }
  return result;
}

const MAX_POINTS = 10;

export default function EnergyChart({ actualData, predictiveData, timeLabels }: Props) {
  if (!actualData.length && !predictiveData.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No chart data available</Text>
      </View>
    );
  }

  // Ensure both series have the same length by padding with 0
  const len = Math.max(actualData.length, predictiveData.length);
  const padded = (arr: number[]) => [...arr, ...Array(len - arr.length).fill(0)];

  const sampledActual = downsample(padded(actualData), MAX_POINTS);
  const sampledPredictive = downsample(padded(predictiveData), MAX_POINTS);
  const sampledLabels = downsample(timeLabels.length ? padded(timeLabels as unknown as number[]) as unknown as string[] : Array(len).fill(''), MAX_POINTS);

  const chartData = {
    labels: sampledLabels,
    datasets: [
      {
        data: sampledActual.map(v => (isNaN(v) || !isFinite(v) ? 0 : v)),
        color: (_opacity: number) => Colors.chartActual,
        strokeWidth: 2.5,
      },
      {
        data: sampledPredictive.map(v => (isNaN(v) || !isFinite(v) ? 0 : v)),
        color: (_opacity: number) => Colors.chartPredictive,
        strokeWidth: 2,
        // dashed line effect via strokeDashArray is not natively supported in
        // react-native-chart-kit, so predictive uses a distinct color instead
      },
    ],
    legend: ['Actual', 'Predictive'],
  };

  const chartConfig = {
    backgroundGradientFrom: Colors.bgCard,
    backgroundGradientTo: Colors.bgCard,
    color: (_opacity: number) => Colors.primary,
    labelColor: (_opacity: number) => Colors.textMuted,
    strokeWidth: 2,
    decimalPlaces: 1,
    propsForDots: {
      r: '3',
      strokeWidth: '1',
      stroke: Colors.bgCard,
    },
    propsForBackgroundLines: {
      stroke: Colors.chartGrid,
      strokeDasharray: '4',
      strokeWidth: 1,
    },
    fillShadowGradientFrom: Colors.primary,
    fillShadowGradientTo: Colors.bgCard,
    fillShadowGradientOpacity: 0,
  };

  return (
    <View style={styles.container}>
      {/* Legend */}
      <View style={styles.legend}>
        <LegendItem color={Colors.chartActual} label="Actual Energy" />
        <LegendItem color={Colors.chartPredictive} label="Predictive Energy" />
      </View>

      <LineChart
        data={chartData}
        width={CHART_WIDTH}
        height={CHART_HEIGHT}
        chartConfig={chartConfig}
        bezier
        style={styles.chart}
        withInnerLines
        withOuterLines={false}
        withHorizontalLabels
        withVerticalLabels
        fromZero
        yAxisSuffix=" kWh"
      />

      <Text style={styles.xAxisLabel}>Time →</Text>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  chart: {
    borderRadius: 12,
    marginHorizontal: 0,
  },
  legend: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 12,
    alignSelf: 'flex-start',
    paddingLeft: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  xAxisLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    alignSelf: 'flex-end',
    marginTop: 4,
    marginRight: 8,
  },
  empty: {
    height: CHART_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: 12,
    width: CHART_WIDTH,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
});
