import type { Preview } from '@storybook/react-vite';
import '../src/styles/global.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    backgrounds: { options: { linho: { name: 'Linho', value: '#fbf6f2' }, tinta: { name: 'Tinta', value: '#221a18' } } },
  },
  initialGlobals: { backgrounds: { value: 'linho' } },
};
export default preview;
