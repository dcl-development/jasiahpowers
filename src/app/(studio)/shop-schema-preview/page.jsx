'use client'

import {Card, Container, Heading, Stack, Text, ThemeProvider, studioTheme} from '@sanity/ui'

/** Dev-only visual checklist of Shop document editor groups (matches studio/schemaTypes/bookPage.js). */
const SHOP_EDITOR_FIELDSETS = [
  {title: 'Homepage announcement', fields: ['Show homepage announcement', 'Homepage announcement text']},
  {title: 'Main', fields: ['Book title', 'Description', 'Photos']},
  {title: 'Sales', fields: ['Starting inventory', 'Pause sales', 'Paused sales message', 'Price label']},
  {title: 'Shipping and refunds', fields: ['Orders and support email', 'Shipping summary', 'Refund policy']},
  {title: 'SEO', fields: ['Page description']},
]

export default function ShopSchemaPreviewPage() {
  if (process.env.NODE_ENV === 'production') {
    return null
  }

  return (
    <ThemeProvider theme={studioTheme}>
      <Container width={1} style={{padding: '2rem 1rem', minHeight: '100vh'}}>
        <Stack gap={4}>
          <Heading as="h1" size={3}>
            Shop — Studio fields (preview)
          </Heading>
          <Text size={1} muted>
            The removed “Shop photo viewer” fieldset is not listed below.
          </Text>
          {SHOP_EDITOR_FIELDSETS.map((group) => (
            <Card key={group.title} border padding={4} radius={3}>
              <Stack gap={3}>
                <Text weight="semibold">{group.title}</Text>
                <Stack gap={2}>
                  {group.fields.map((field) => (
                    <Text key={field} size={1}>
                      {field}
                    </Text>
                  ))}
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      </Container>
    </ThemeProvider>
  )
}