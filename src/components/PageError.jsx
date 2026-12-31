import { Component } from 'react'

/** Shown in place of a page that could not open, so the site never goes blank. */
export default class PageError extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="container-x min-h-viewport flex flex-col items-center justify-center gap-7 text-center">
        <h1 className="title-serif text-5xl italic sm:text-6xl">This page didn't load</h1>
        <p className="text-lg text-bone/85">Check your connection and try again</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-gold px-8 py-4 font-semibold text-obsidian"
        >
          Try again
        </button>
      </div>
    )
  }
}
