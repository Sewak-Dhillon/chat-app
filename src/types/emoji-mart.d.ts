// src/types/emoji-mart.d.ts
declare module 'emoji-mart' {
  import * as React from 'react';

  export interface PickerProps {
    onSelect?: (emoji: any) => void;
    title?: string;
    emoji?: string;
    style?: React.CSSProperties;
    theme?: 'light' | 'dark' | 'auto';
    showPreview?: boolean;
    showSkinTones?: boolean;
    emojiTooltip?: boolean;
    defaultSkin?: number;
    color?: string;
    set?: string;
    i18n?: Record<string, any>;
  }

  export class Picker extends React.Component<PickerProps> {}
}
