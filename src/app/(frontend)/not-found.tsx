import Link from 'next/link'
import { Peak } from '@/components/site/Symbols'

export default function NotFound() {
  return (
    <section className="grid min-h-[80svh] place-items-center px-6 pb-20 pt-32 text-center">
      <div>
        <Peak className="mx-auto h-20 w-auto text-sand" />
        <h1 className="display mt-6 text-5xl">Off the map.</h1>
        <p className="hand mt-2 -rotate-2 text-3xl text-violet-ink">happens to the best of us</p>
        <p className="mt-4 text-earth">This page doesn’t exist — but plenty of trails do.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Home
          </Link>
          <Link href="/journal" className="btn btn-ghost">
            The journal
          </Link>
        </div>
      </div>
    </section>
  )
}
