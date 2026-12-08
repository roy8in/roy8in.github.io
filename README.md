# Roy's Blog — Research Journal

Jekyll / Minimal Mistakes, hosted on GitHub Pages.

## Writing a post

Create `_posts/YYYY-MM-DD-slug.md` with the following front matter:

    ---
    title: "Article title"
    description: "One or two sentences summarizing the article."
    categories: [macro]
    tags: [Inflation, Fed]
    toc: true
    math: true
    ---

Use one of the topic IDs in `_data/topics.yml`: macro, asset-allocation,
quantitative, financial-history, reading-notes. Other categories and uncategorized posts appear in All topics. Use tags for specific concepts.
Keep category and slug stable after publication because the existing permalink
format includes categories. Use H2 and H3 headings for the table of contents.
Set `toc: false` or `math: false` for short or non-mathematical posts.
Search matches normalized Korean and English substrings across title, text,
categories and tags; `search: false` excludes a post from search. Use
`published: false` or drafts for content that should not be published.

## Local preview

Install Ruby and Bundler, then run `bundle install` and
`bundle exec jekyll serve`. GitHub Pages deploys from the configured source.
No external search service or custom Jekyll plugin is required.

The upstream theme is pinned to Minimal Mistakes 4.24.0 in `_config.yml`.
Unmodified theme templates are loaded from that version. Local overrides,
Sass dependencies, and the JavaScript source/build configuration are retained.
To rebuild the theme JavaScript bundle, use `npm install` and `npm run build:js`.

