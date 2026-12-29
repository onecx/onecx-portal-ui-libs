import { injectInstanceIdSuffix } from '../../utils/instance-id.utils'
import { Component, computed, effect, inject, Input, input, output, ChangeDetectionStrategy } from '@angular/core'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataColumnNameId } from '../../model/data-column-name-id.model'
import { DataTableColumn } from '../../model/data-table-column.model'
import { SelectChangeEvent } from '@openng/optimus-ui/select'
import { DataViewStateService } from '../../services/data-view-state.service'

export type ListGridSort = { sortColumn: string; sortDirection: DataSortDirection }
export interface DataListGridSortingComponentState {
  sorting?: ListGridSort
}

@Component({
  standalone: false,
  selector: 'ocx-data-list-grid-sorting',
  templateUrl: './data-list-grid-sorting.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./data-list-grid-sorting.component.scss'],
})
export class DataListGridSortingComponent {
  /** Keeps the element ids unique per instance; empty for the first instance, see {@link injectInstanceIdSuffix}. */
  readonly idSuffix = injectInstanceIdSuffix('ocx-data-list-grid-sorting')
  readonly stateService = inject(DataViewStateService)

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.columns.set(value)
  }

  readonly sortStates = input<DataSortDirection[]>([DataSortDirection.ASCENDING, DataSortDirection.DESCENDING])

  @Input()
  set sortDirection(value: DataSortDirection) {
    this.stateService.sortDirection.set(value)
  }

  @Input()
  set sortField(value: string) {
    this.stateService.sortColumn.set(value)
  }

  readonly sortChange = output<string>()
  readonly sortDirectionChange = output<DataSortDirection>()
  readonly componentStateChanged = output<DataListGridSortingComponentState>()
  readonly columnsChange = output<string[]>()

  readonly dropdownOptions = computed<DataColumnNameId[]>(() => {
    return this.stateService
      .columns()
      .filter((c) => !!c.sortable)
      .map((c) => ({ columnId: c.id, columnName: c.nameKey }))
  })

  readonly selectedSortingOption = computed<DataColumnNameId | undefined>(() => {
    const sortField = this.stateService.sortColumn()
    return this.dropdownOptions().find((e) => e.columnId === sortField)
  })

  constructor() {
    effect(() => {
      this.componentStateChanged.emit({
        sorting: {
          sortColumn: this.stateService.sortColumn(),
          sortDirection: this.stateService.sortDirection(),
        },
      })
    })
  }

  selectSorting(event: SelectChangeEvent): void {
    this.stateService.sortColumn.set(event.value.columnId)
    this.sortChange.emit(event.value.columnId)
  }

  sortDirectionChanged(): void {
    const newSortDirection = this.nextSortDirection()
    this.stateService.sortDirection.set(newSortDirection)
    this.sortDirectionChange.emit(newSortDirection)
  }

  nextSortDirection(): DataSortDirection {
    const states = this.sortStates()
    return states[(states.indexOf(this.stateService.sortDirection()) + 1) % states.length]
  }

  sortIcon(): string {
    switch (this.stateService.sortDirection()) {
      case DataSortDirection.ASCENDING:
        return 'pi-sort-amount-up'
      case DataSortDirection.DESCENDING:
        return 'pi-sort-amount-down'
      default:
        return 'pi-sort-alt'
    }
  }

  sortIconTitle(): string {
    return this.sortDirectionToTitle(this.nextSortDirection())
  }

  sortDirectionToLabel(sortDirection: DataSortDirection): string {
    return this.sortDirectionKeys(sortDirection).label
  }

  sortDirectionToTitle(sortDirection: DataSortDirection): string {
    return this.sortDirectionKeys(sortDirection).title
  }

  private sortDirectionKeys(sortDirection: DataSortDirection): { label: string; title: string } {
    switch (sortDirection) {
      case DataSortDirection.ASCENDING:
        return {
          label: 'OCX_LIST_GRID_SORT.DIRECTION.ASCENDING',
          title: 'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.ASCENDING_TOOLTIP',
        }
      case DataSortDirection.DESCENDING:
        return {
          label: 'OCX_LIST_GRID_SORT.DIRECTION.DESCENDING',
          title: 'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.DESCENDING_TOOLTIP',
        }
      default:
        return {
          label: 'OCX_LIST_GRID_SORT.DIRECTION.NONE',
          title: 'OCX_LIST_GRID_SORT.TOGGLE_BUTTON.DEFAULT_TOOLTIP',
        }
    }
  }
}
