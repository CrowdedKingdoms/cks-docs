import type {PrismTheme} from 'prism-react-renderer';

/**
 * The redesign's code colors. Code blocks are dark in both site themes, so one theme
 * serves both (themeConfig.prism.theme and darkTheme).
 */
const theme: PrismTheme = {
  plain: {color: '#f2f4fa', backgroundColor: '#171a21'},
  styles: [
    {types: ['comment', 'prolog', 'doctype', 'cdata'], style: {color: '#a8b1be', fontStyle: 'italic'}},
    {types: ['punctuation'], style: {color: '#c9cfd9'}},
    {types: ['keyword', 'atrule', 'important', 'builtin', 'selector'], style: {color: '#f6b353'}},
    {types: ['string', 'char', 'attr-value', 'regex', 'inserted'], style: {color: '#98dbbc'}},
    {types: ['function', 'class-name', 'tag', 'attr-name'], style: {color: '#a7cdff'}},
    {types: ['number', 'boolean', 'constant', 'symbol', 'entity', 'url'], style: {color: '#f0a8d0'}},
    {types: ['property', 'variable', 'parameter'], style: {color: '#e8ecf4'}},
    {types: ['operator'], style: {color: '#c9cfd9'}},
    {types: ['deleted'], style: {color: '#ff8f8f'}},
    {types: ['italic'], style: {fontStyle: 'italic'}},
    {types: ['bold'], style: {fontWeight: 'bold'}},
  ],
};

export default theme;
