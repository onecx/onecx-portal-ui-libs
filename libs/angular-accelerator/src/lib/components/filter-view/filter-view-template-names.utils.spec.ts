import { firstValueFrom, of } from 'rxjs'
import type { TemplateRef } from '@angular/core'
import type { PrimeTemplate } from '@openng/optimus-ui/api'
import { ColumnType } from '../../model/column-type.model'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { CHIP_TEMPLATE_NAMES, ColumnTemplateResolver } from './filter-view-template-names.utils'

function makeTemplate(name: string): PrimeTemplate {
  return {
    name,
    getType: () => name,
    template: { name } as unknown as TemplateRef<unknown>,
  } as unknown as PrimeTemplate
}

function makeColumn(id: string, columnType = ColumnType.STRING): DataTableColumn {
  return { id, nameKey: id.toUpperCase(), columnType } as DataTableColumn
}

async function resolveFirst(
  resolver: ColumnTemplateResolver,
  columns: DataTableColumn[]
): Promise<Record<string, TemplateRef<unknown> | null>> {
  const stream = resolver.resolve(CHIP_TEMPLATE_NAMES, columns)
  expect(stream).toBeDefined()
  if (!stream) {
    throw new Error('Expected a template stream')
  }
  return firstValueFrom(stream)
}

describe('ColumnTemplateResolver', () => {
  it('given no columns, when resolving templates, then it returns undefined', () => {
    const resolver = new ColumnTemplateResolver(of([]), of(undefined))

    expect(resolver.resolve(CHIP_TEMPLATE_NAMES, [])).toBeUndefined()
  })

  it('given a column-specific override and a type template, when resolving, then the column override wins', async () => {
    const columnOverride = makeTemplate('statusIdFilterChip')
    const typeDefault = makeTemplate('stringFilterChipValue')
    const resolver = new ColumnTemplateResolver(of([typeDefault]), of([columnOverride]))

    const resolved = await resolveFirst(resolver, [makeColumn('status')])

    expect(resolved['status']).toBe(columnOverride.template)
  })

  it('given only a type template and no passed-in templates, when resolving, then the type template is used', async () => {
    const typeDefault = makeTemplate('defaultStringValue')
    const resolver = new ColumnTemplateResolver(of([typeDefault]), of(undefined))

    const resolved = await resolveFirst(resolver, [makeColumn('status')])

    expect(resolved['status']).toBe(typeDefault.template)
  })

  it('given neither a column nor a type template, when resolving, then it resolves to null', async () => {
    const resolver = new ColumnTemplateResolver(of([]), of(null))

    const resolved = await resolveFirst(resolver, [makeColumn('status')])

    expect(resolved['status']).toBeNull()
  })

  it('given repeated lookups for the same column, when resolving, then the cached template is reused', async () => {
    const typeDefault = makeTemplate('defaultStringValue')
    const resolver = new ColumnTemplateResolver(of([typeDefault]), of([]))
    const col = makeColumn('status')

    const first = await resolveFirst(resolver, [col])
    const second = await resolveFirst(resolver, [col])

    expect(first['status']).toBe(typeDefault.template)
    expect(second['status']).toBe(typeDefault.template)
  })
})
