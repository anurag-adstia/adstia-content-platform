import ChartBarGroupedView from '@/components/bloks/ChartBarGroupedView';
import ChartCircleView from '@/components/bloks/ChartCircleView';
import HorizontalChartBarView from '@/components/bloks/HorizontalChartBarView';
import InsuranceCalculatorView from '@/components/bloks/InsuranceCalculatorView';
import { RichText } from '@/components/rich-text/RichText';
import { linkHref } from '@/lib/content/links';
import { hasRichText } from '@/lib/content/richText';

import { nestedContext, type BlockContext, type BlockProps } from './types';

/**
 * Charts and the calculator. Chart values are numbers in Payload and text in Storyblok, where
 * the chart showed them verbatim; every live value converts both ways unchanged, so String()
 * reproduces the same text.
 */
const text = (value: number | null | undefined) =>
  value === null || value === undefined ? undefined : String(value);

const description = (value: unknown, context: BlockContext) =>
  hasRichText(value) ? <RichText value={value} context={nestedContext(context)} /> : undefined;

const key = (id: string | null | undefined, index: number) => id ?? String(index);

export function ChartCircleBlock({ block, context }: BlockProps<'chartCircle'>) {
  return (
    <ChartCircleView
      chart={{
        title: block.title,
        specialSymbol: block.specialSymbol,
        footnote: block.footnote,
        items: block.items?.map((row, index) => ({
          key: key(row.id, index),
          label: row.label,
          value: text(row.value),
          color: row.color,
        })),
      }}
      description={description(block.description, context)}
    />
  );
}

export function ChartBarGroupedBlock({ block, context }: BlockProps<'chartBarGrouped'>) {
  return (
    <ChartBarGroupedView
      chart={{
        title: block.title,
        specialSymbol: block.specialSymbol,
        chartLayout: block.chartLayout,
        seriesOneLabel: block.seriesOneLabel,
        seriesTwoLabel: block.seriesTwoLabel,
        footnote: block.footnote,
        items: block.items?.map((row, index) => ({
          key: key(row.id, index),
          label: row.label,
          seriesOneValue: text(row.seriesOneValue),
          seriesTwoValue: text(row.seriesTwoValue),
          seriesOneColor: row.seriesOneColor,
          seriesTwoColor: row.seriesTwoColor,
        })),
      }}
      description={description(block.description, context)}
    />
  );
}

export function ChartBarHorizontalBlock({ block, context }: BlockProps<'chartBarHorizontal'>) {
  return (
    <HorizontalChartBarView
      chart={{
        title: block.title,
        chartLayout: block.chartLayout,
        xAxisLabel: block.xAxisLabel,
        footnote: block.footnote,
        items: block.items?.map((row, index) => ({
          key: key(row.id, index),
          label: row.label,
          value: text(row.value),
          color: row.color,
        })),
      }}
      description={description(block.description, context)}
    />
  );
}

/**
 * insuranceCalculator. The call to action falls back to "/" when no link is set, as before
 * (the Storyblok version used the link's raw cached_url; links now resolve like every other link).
 */
export function InsuranceCalculatorBlock({ block, context }: BlockProps<'insuranceCalculator'>) {
  const href = linkHref(block.ctaUrl);
  return (
    <InsuranceCalculatorView
      calculator={block}
      ctaHref={href === '#' ? '/' : href}
      productType={context.productType ?? undefined}
    />
  );
}
