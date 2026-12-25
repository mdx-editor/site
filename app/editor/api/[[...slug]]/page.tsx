/* eslint-disable react-refresh/only-export-components */
import { MDXRemote } from 'next-mdx-remote/rsc'
import rehypePrism from 'rehype-prism-plus'
import rehypeSlug from 'rehype-slug'
import rehypeRewrite from 'rehype-rewrite'
import { Root, RootContent } from 'hast'
import remarkGfm from 'remark-gfm'
import * as fs from 'fs'
import { posix as path } from 'path'
import classNames from 'classnames'
import { apiSlug } from '../apiSlug'

interface SlugParam {
  slug: string[]
}

export function generateStaticParams() {
  const files: SlugParam[] = []

  function readFilesRecursively(currentPath: string) {
    const entries = fs.readdirSync(currentPath)

    for (const entry of entries) {
      const entryPath = path.join(currentPath, entry)
      const stat = fs.statSync(entryPath)

      if (stat.isDirectory()) {
        readFilesRecursively(entryPath)
      } else if (stat.isFile() && path.extname(entryPath) === '.md') {
        const slugParts = apiSlug(path.relative('api-ref', entryPath)).split('/')

        files.push({
          slug: slugParts,
        })
      }
    }
  }

  readFilesRecursively('./api-ref')

  return files
}

interface PageParams {
  slug?: string[]
}

export function generateMetadata({ params }: { params: PageParams }) {
  let slug = params.slug
  if (!slug) {
    slug = ['API Reference']
  }

  return {
    title: `${slug.at(-1)} | MDXEditor`,
    description:
      'MDXEditor is an open-source React component that lets your users edit markdown documents naturally, just like in Google docs or Notion.',
  }
}

export default function Page({ params }: { params: PageParams }) {
  const slug = decodeURIComponent(params.slug?.join('/') ?? '')
  const file = fs.existsSync(`./api-ref/${slug}.md`) ? `${slug}.md` : path.join(slug, 'README.md')
  const pageContent = fs.readFileSync(`./api-ref/${file}`, 'utf-8')

  return (
    <div className={classNames({ homepage: !slug })}>
      <MDXRemote
        source={pageContent}
        options={{
          mdxOptions: {
            remarkPlugins: [remarkGfm],
            rehypePlugins: [
              rehypeSlug,
              rehypePrism,
              [
                rehypeRewrite,
                {
                  selector: 'a',
                  rewrite(node: Root | RootContent) {
                    if (node.type === 'element' && typeof node.properties?.href === 'string') {
                      const [target, fragment] = node.properties.href.split('#')
                      if (target.endsWith('.md') && !/^(?:\w+:|\/)/.test(target)) {
                        const destination = apiSlug(path.join(path.dirname(file), target))
                        node.properties.href = `/editor/api/${destination}${fragment ? '#' + fragment : ''}`
                      }
                    }
                  },
                },
              ],
            ],
            format: 'md',
          },
          parseFrontmatter: true,
        }}
      />
    </div>
  )
}
