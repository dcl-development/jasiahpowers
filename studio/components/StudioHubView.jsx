'use client'

import {BasketIcon} from '@sanity/icons/Basket'
import {CogIcon} from '@sanity/icons/Cog'
import {DashboardIcon} from '@sanity/icons/Dashboard'
import {EarthGlobeIcon} from '@sanity/icons/EarthGlobe'
import {HomeIcon} from '@sanity/icons/Home'
import {ImagesIcon} from '@sanity/icons/Images'
import {LaunchIcon} from '@sanity/icons/Launch'
import {ProjectsIcon} from '@sanity/icons/Projects'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {Box, Button, Card, Container, Flex, Grid, Heading, Spinner, Stack, Text} from '@sanity/ui'
import {IntentLink, Link} from 'sanity/router'

import {
  BOOK_PAGE_ID,
  HOME_PAGE_ID,
  PHOTOS_ID,
  SITE_SETTINGS_ID,
} from '../lib/documentIds'
import {announcementStatus, formatCopiesSold, shopStatusLine} from '../lib/hubDashboard'

export {buildHubAttention} from '../lib/hubDashboard'

const tapTarget = {minHeight: '44px'}

const sectionLinks = [
  {path: 'homePage', label: 'Homepage', icon: HomeIcon, type: 'homePage', id: HOME_PAGE_ID},
  {path: 'project', label: 'Projects', icon: ProjectsIcon},
  {path: 'photoGallery', label: 'Photos', icon: ImagesIcon, type: 'photoGallery', id: PHOTOS_ID},
  {path: 'bookPage', label: 'Shop', icon: BasketIcon, type: 'bookPage', id: BOOK_PAGE_ID},
  {
    path: 'siteSettings',
    label: 'Site settings',
    icon: CogIcon,
    type: 'siteSettings',
    id: SITE_SETTINGS_ID,
  },
]

function structureHref(basePath, segment) {
  return `${basePath.replace(/\/$/, '')}/structure/${segment}`
}

function siteOrigin() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://jasiahpowers.com'
}

function StatusRow({label, value, detail, tone = 'default'}) {
  return (
    <Card tone={tone} border radius={3} padding={3}>
      <Stack gap={2}>
        <Text size={1} muted>
          {label}
        </Text>
        <Text size={2} weight="semibold">
          {value}
        </Text>
        {detail ? (
          <Text size={1} muted>
            {detail}
          </Text>
        ) : null}
      </Stack>
    </Card>
  )
}

function unpublishedSummary(count) {
  if (count === 0) return {label: 'Published', tone: 'default'}
  if (count === 1) return {label: '1 section has unpublished changes', tone: 'caution'}
  return {label: `${count} sections have unpublished changes`, tone: 'caution'}
}

export function StudioHubView({
  basePath = '/studio',
  book = null,
  stats = null,
  statsFailed = false,
  unpublishedCount = 0,
  attention = [],
  loading = false,
  failed = false,
  onRetry,
}) {
  const showAttention = attention.length > 0
  const loaded = !loading && !failed
  const shop = shopStatusLine({book, stats})
  const copiesLine = formatCopiesSold(stats, book?.startingInventory)
  const announcement = announcementStatus(book)
  const unpublished = unpublishedSummary(unpublishedCount)

  return (
    <Box padding={[3, 4, 5, 6]} style={{overflow: 'auto', height: '100%'}}>
      <Container width={2}>
        <Stack gap={5}>
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Flex align="center" gap={2}>
              <Text size={3}>
                <DashboardIcon />
              </Text>
              <Heading as="h1" size={4}>
                Hub
              </Heading>
            </Flex>
            <Flex gap={2} wrap="wrap">
              <Button
                as="a"
                href={siteOrigin()}
                target="_blank"
                rel="noopener noreferrer"
                text="View site"
                icon={EarthGlobeIcon}
                mode="default"
                tone="primary"
                style={tapTarget}
              />
              <Button
                as="a"
                href={`${siteOrigin()}/shop`}
                target="_blank"
                rel="noopener noreferrer"
                text="View shop"
                iconRight={LaunchIcon}
                mode="bleed"
                style={tapTarget}
              />
            </Flex>
          </Flex>

          <Text size={1} muted>
            Open a section to edit the live site. Publish when you are ready — changes usually show
            within about a minute.
          </Text>

          {failed ? (
            <Card tone="critical" border radius={3} padding={3}>
              <Flex align="center" gap={3} wrap="wrap">
                <Text size={1}>Could not load status.</Text>
                <Button
                  text="Retry"
                  mode="ghost"
                  fontSize={1}
                  onClick={onRetry}
                  style={tapTarget}
                />
              </Flex>
            </Card>
          ) : null}

          {loading ? (
            <Flex align="center" gap={2} role="status">
              <Spinner muted />
              <Text size={1} muted>
                Loading…
              </Text>
            </Flex>
          ) : null}

          {loaded && book ? (
            <Stack gap={3}>
              <Heading as="h2" size={1}>
                Status
              </Heading>
              <Grid gap={2} columns={[1, 2]}>
                <StatusRow
                  label="Shop"
                  value={shop.label}
                  detail={
                    statsFailed ? 'Could not refresh sales count — try Retry.' : copiesLine
                  }
                  tone={shop.tone}
                />
                <StatusRow
                  label="Homepage bar"
                  value={announcement.label}
                  tone={announcement.tone}
                />
                <StatusRow
                  label="Site content"
                  value={unpublished.label}
                  tone={unpublished.tone}
                />
              </Grid>
            </Stack>
          ) : null}

          {loaded && showAttention ? (
            <Card tone="caution" border radius={3} padding={3}>
              <Stack gap={3}>
                <Flex align="center" gap={2}>
                  <WarningOutlineIcon />
                  <Heading as="h2" size={1}>
                    Needs attention
                  </Heading>
                </Flex>
                <Flex gap={2} direction="column">
                  {attention.map((item) => (
                    <Button
                      key={item.key}
                      as={IntentLink}
                      intent="edit"
                      params={item.intent}
                      mode="ghost"
                      text={item.text}
                      style={{...tapTarget, justifyContent: 'flex-start'}}
                    />
                  ))}
                </Flex>
              </Stack>
            </Card>
          ) : null}

          {loaded ? (
            <Stack gap={3}>
              <Heading as="h2" size={1}>
                Edit your site
              </Heading>
              <Grid gap={2} style={{gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))'}}>
                {sectionLinks.map((item) => {
                  const Icon = item.icon
                  if (item.type && item.id) {
                    return (
                      <Button
                        key={item.path}
                        as={IntentLink}
                        intent="edit"
                        params={{id: item.id, type: item.type}}
                        mode="ghost"
                        icon={Icon}
                        text={item.label}
                        style={tapTarget}
                      />
                    )
                  }
                  return (
                    <Button
                      key={item.path}
                      as={Link}
                      href={structureHref(basePath, item.path)}
                      mode="ghost"
                      icon={Icon}
                      text={item.label}
                      style={tapTarget}
                    />
                  )
                })}
              </Grid>
            </Stack>
          ) : null}
        </Stack>
      </Container>
    </Box>
  )
}