import { checkEachIsLibOrApp } from '../../../src/repo/workspaces/checkEachIsLibOrApp'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const lib = createTestWorkspace('@fix/a', 'libs/a')
const devkit = createTestWorkspace('devkit', 'dev/devkit')
const work = createTestWorkspace('work', 'dev/work')

describe(checkEachIsLibOrApp.name, () => {
  it('should refuse a dev workspace that is named, for a build and for a publish, and say why', () => {
    expect(() => {
      return checkEachIsLibOrApp([lib, devkit], 'built')
    }).toThrow('dev/devkit is a dev workspace, which runs from its source: it is not built')
    expect(() => {
      return checkEachIsLibOrApp([devkit], 'published')
    }).toThrow('dev/devkit is a dev workspace, which runs from its source: it is not published')
  })

  it('should name each workspace that is refused, and pass libs and apps', () => {
    expect(() => {
      return checkEachIsLibOrApp([devkit, work], 'built')
    }).toThrow(
      'dev/devkit is a dev workspace, which runs from its source: it is not built\ndev/work is a dev workspace, which runs from its source: it is not built'
    )
    expect(() => {
      return checkEachIsLibOrApp([lib, createTestWorkspace('app', 'apps/app')], 'built')
    }).not.toThrow()
  })
})
