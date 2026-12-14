import {parseTechnology} from './technology.mjs';

const react='Builds screens from reusable pieces, like cards, forms, and navigation.';
const purpose={
 HTML:'Gives web pages their structure, including headings, links, and forms.',
 CSS:'Controls how screens look and how layouts adapt to different screen sizes.',
 JavaScript:'Makes screens respond to actions, like opening a menu or submitting a form.',
 TypeScript:'Helps developers catch mistakes in the information a screen expects before people use it.',
 'CSS Modules':'Keeps a component’s styles from accidentally changing other parts of the app.',
 'Grove Web Components':'Brings in New Jersey’s shared interface pieces, such as the divider between sections.',
 'Web Components':'Lets teams build pieces of an interface that can be reused across websites.',
 'Material UI':'Provides ready-made React components, like dialogs and form controls.',
 'Radix UI':'Provides interaction building blocks, like menus and dialogs, that teams can style themselves.',
 'shadcn/ui':'Gives the team editable starting points for common interface components.',
 'Tailwind CSS':'Gives developers reusable styling choices for things like spacing, color, and layout.',
 Bootstrap:'Provides common interface patterns and layouts that adapt to different screens.',
 React:react,
 'React 19':react,
 'Next.js':'Organizes React screens into a website and helps decide how pages are delivered.',
 Vue:'Builds interactive screens from pieces the team can reuse.',
 Nuxt:'Organizes Vue screens into a website and helps decide how pages are delivered.',
 Angular:'Provides a consistent way to build and organize screens, forms, and navigation.',
 Svelte:'Turns reusable design pieces into interactive web screens.',
 SvelteKit:'Organizes Svelte screens into pages and connects them to the rest of the website.',
 Astro:'Builds content-focused pages that can still include interactive elements where needed.',
 Lit:'Helps teams build interface components they can reuse across different websites.',
 'React Native':'Builds iPhone and Android screens using React.',
 Flutter:'Lets a team build an app for multiple devices from one shared set of code.',
 SwiftUI:'Builds app screens using Apple’s tools and interface patterns.',
 'Android Jetpack Compose':'Builds Android screens using Google’s interface tools.',
 'Salesforce Lightning Web Components':'Builds reusable screens and controls that work inside Salesforce.',
 ServiceNow:'Builds forms, screens, and workflows within ServiceNow.',
 'Microsoft Power Apps':'Builds business apps and forms using Microsoft’s app tools.',
 WordPress:'Lets a team build and manage a site that editors can update.'
};

export function describeStack(stack){
 return parseTechnology(stack).picked.map(name=>({
  name,purpose:Object.hasOwn(purpose,name)?purpose[name]:'Foundry keeps this tool in the workspace. Confirm its role with your team.'
 }));
}
