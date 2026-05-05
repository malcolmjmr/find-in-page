import '../ui/global.css'
import { mount } from 'svelte'
import App from '../ui/App.svelte'

mount(App, {
  target: document.getElementById('app')!,
  props: { surface: 'sidepanel' },
})
