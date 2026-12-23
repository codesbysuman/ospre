declare module 'dom-anchor-text-position' {
  export interface TextPositionSelector {
    start: number
    end: number
  }
  export function fromRange(root: Node, range: Range): TextPositionSelector
  export function toRange(root: Node, selector: TextPositionSelector): Range | null
}

declare module 'dom-anchor-text-quote' {
  export interface TextQuoteSelector {
    exact: string
    prefix?: string
    suffix?: string
  }
  export interface TextQuoteOptions {
    hint?: number
  }
  export function fromRange(root: Node, range: Range): TextQuoteSelector
  export function toRange(
    root: Node,
    selector: TextQuoteSelector,
    options?: TextQuoteOptions,
  ): Range | null
}
