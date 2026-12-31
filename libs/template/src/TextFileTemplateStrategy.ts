import type { Static } from '@sinclair/typebox'
import type { TArray } from '@sinclair/typebox'
import type { TString } from '@sinclair/typebox'
import type { TemplateStrategy } from './types/TemplateStrategy'
import { Type } from '@sinclair/typebox'

/**
 * Template strategy for handling multi-line text file templates.
 *
 * Converts arrays of strings to newline-separated text and parses text files
 * back to string arrays by splitting on newlines. Ideal for processing
 * configuration files, scripts, or any line-based text content.
 */
export class TextFileTemplateStrategy implements TemplateStrategy<TArray<TString>> {
  readonly templateSchema = Type.Array(Type.String())

  /**
   * Joins string array into newline-separated text.
   */
  templateToString(template: Readonly<Static<TArray<TString>>>): string {
    return template.join('\n')
  }

  /**
   * Splits text content into string array by newlines.
   */
  render(populated: string): Static<TArray<TString>> {
    return populated.split('\n')
  }
}
