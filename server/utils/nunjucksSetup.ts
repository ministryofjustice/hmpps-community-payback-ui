/* eslint-disable no-param-reassign */
import path from 'path'
import nunjucks from 'nunjucks'
import express from 'express'
import fs from 'fs'
import { initialiseName } from './utils'
import DateTimeUtils from './dateTimeUtils'
import config from '../config'
import logger from '../../logger'
import paths from '../paths'
import HtmlUtils from './htmlUtils'
import GovUkRadioGroup from '../forms/GovUkRadioGroup'
import { paginationComponentParams } from './paginationUtils'
import { buildDocumentTitle } from './documentTitleUtils'
import GovUKComponentUtils from './govUkComponentUtils'
import CourseCompletionUtils from './courseCompletionUtils'
import { outageBannerText } from './outageBannerUtils'

export default function nunjucksSetup(app: express.Express): void {
  app.set('view engine', 'njk')

  app.locals.asset_path = '/assets/'
  app.locals.applicationName = 'Manage community payback'
  app.locals.environmentName = config.environmentName
  app.locals.environmentNameColour = config.environmentName === 'PRE-PRODUCTION' ? 'govuk-tag--green' : ''
  app.locals.supportEmailAddress = config.supportEmailAddress
  app.locals.productGuidanceUrl = config.productGuidanceUrl
  app.locals.applicationInsightsConnectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING || undefined
  app.locals.outageBannerText = outageBannerText(config.outageBanner)
  let assetManifest: Record<string, string> = {}

  try {
    const assetMetadataPath = path.resolve(__dirname, '../../assets/manifest.json')
    assetManifest = JSON.parse(fs.readFileSync(assetMetadataPath, 'utf8'))
  } catch (e) {
    if (process.env.NODE_ENV !== 'test') {
      logger.error(e, 'Could not read asset manifest file')
    }
  }

  const njkEnv = nunjucks.configure(
    [
      path.join(__dirname, '../../server/views'),
      'node_modules/govuk-frontend/dist/',
      'node_modules/@ministryofjustice/frontend/',
      'node_modules/@ministryofjustice/probation-search-frontend/components/',
      'node_modules/@ministryofjustice/hmpps-probation-frontend-components/dist/assets/',
    ],
    {
      autoescape: true,
      express: app,
    },
  )

  njkEnv.addFilter('initialiseName', initialiseName)
  njkEnv.addFilter('assetMap', (url: string) => assetManifest[url] || url)
  njkEnv.addFilter('urldecode', (str: string) => decodeURIComponent(str))

  njkEnv.addGlobal('paths', paths)
  njkEnv.addGlobal('htmlUtils', HtmlUtils)
  njkEnv.addGlobal('GovUkRadioGroup', GovUkRadioGroup)
  njkEnv.addGlobal('dateTimeUtils', DateTimeUtils)
  njkEnv.addGlobal('courseCompletionUtils', CourseCompletionUtils)
  njkEnv.addGlobal('paginationComponentParams', paginationComponentParams)
  njkEnv.addGlobal('buildDocumentTitle', buildDocumentTitle)
  njkEnv.addGlobal('mergeObjects', (obj1: Record<string, unknown>, obj2: Record<string, unknown>) => {
    return { ...(obj1 ?? {}), ...(obj2 ?? {}) }
  })
  njkEnv.addFilter('summaryListRowsWithAndWithoutActions', GovUKComponentUtils.summaryListRowsWithAndWithoutActions)
}
