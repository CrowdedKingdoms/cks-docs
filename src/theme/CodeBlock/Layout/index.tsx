import React, {type ReactNode} from 'react';
import clsx from 'clsx';
import {useCodeBlockContext} from '@docusaurus/theme-common/internal';
import Container from '@theme/CodeBlock/Container';
import Title from '@theme/CodeBlock/Title';
import Content from '@theme/CodeBlock/Content';
import Buttons from '@theme/CodeBlock/Buttons';
import type {Props} from '@theme/CodeBlock/Layout';

/**
 * Every code block gets the same header bar: its title, or else its language, on the
 * left and the Copy and word-wrap buttons on the right. The stock layout shows a bar
 * only when a block has a title and hides the buttons until hover, so most blocks had
 * no visible label or Copy button.
 */
export default function CodeBlockLayout({className}: Props): ReactNode {
  const {metadata} = useCodeBlockContext();
  const label = metadata.title ? (
    <Title>{metadata.title}</Title>
  ) : (
    metadata.language && metadata.language !== 'text' ? metadata.language : 'code'
  );
  return (
    <Container as="div" className={clsx(className, metadata.className, 'ck-code')}>
      <div className="ck-code__bar">
        <span className="ck-code__label">{label}</span>
        <Buttons className="ck-code__buttons" />
      </div>
      <div>
        <Content />
      </div>
    </Container>
  );
}
