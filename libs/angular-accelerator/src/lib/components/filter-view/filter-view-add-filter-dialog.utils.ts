import { first, mergeMap, tap } from 'rxjs'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { DestroyRef, inject } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import type { Observable } from 'rxjs'
import type { DataTableColumn } from '../../model/data-table-column.model'
import type { Filter } from '../../model/filter.model'
import { PortalDialogService } from '../../services/portal-dialog.service'
import type { DialogState } from '../../services/portal-dialog.service'
import { AddFilterDialogComponent } from './add-filter-dialog/add-filter-dialog.component'

/** Everything the "Add Filter" dialog is opened with, as the filter view builds it. */
export interface FilterDialogSetup {
  columns: DataTableColumn[]
  closeAriaLabel: string
  preselectColumnId: string | undefined
  initiatorRef: HTMLElement | undefined
}

/** The state the filter view reads and writes while the dialog decides which filters to apply. */
export interface FilterDialogState {
  data(): unknown
  filters(): Filter[]
  setFilters(filters: Filter[]): void
}

/**
 * Opens the "Add Filter" dialog through the portal and hands the confirmed filters to the filter
 * view. The dialog is a portal content, so it has no access to the view that opened it.
 */
export class AddFilterDialogOpener {
  private readonly portalDialogService = inject(PortalDialogService)
  private readonly translateService = inject(TranslateService)
  private readonly destroyRef = inject(DestroyRef)
  private readonly state: FilterDialogState
  private readonly applyFilters: (filters: Filter[]) => void

  constructor(state: FilterDialogState, applyFilters: (filters: Filter[]) => void) {
    this.state = state
    this.applyFilters = applyFilters
  }

  /** Opens the dialog for the given columns; does nothing when the view has nothing to filter. */
  open(columns: DataTableColumn[], preselectColumnId: string | undefined, event: Event | undefined): void {
    if (columns.length === 0) {
      return
    }
    // PortalDialogService does not translate closeAriaLabel
    this.translateService
      .get('OCX_FILTER_VIEW.ADD_FILTER.DIALOG.ARIA_CLOSE_LABEL')
      .pipe(
        first(),
        mergeMap((closeAriaLabel) =>
          this.openDialog({
            columns,
            closeAriaLabel,
            preselectColumnId,
            initiatorRef: (event?.currentTarget ?? undefined) as HTMLElement | undefined,
          })
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe()
  }

  private openDialog(request: FilterDialogSetup): Observable<DialogState<Filter[]> | null> {
    return this.portalDialogService
      .openDialog<Filter[]>(
        'OCX_FILTER_VIEW.ADD_FILTER.DIALOG.TITLE',
        this.dialogInputs(request),
        'OCX_FILTER_VIEW.ADD_FILTER.DIALOG.CONFIRM_BUTTON',
        'OCX_FILTER_VIEW.ADD_FILTER.DIALOG.CANCEL_BUTTON',
        {
          closeAriaLabel: request.closeAriaLabel,
          width: 'min(350px, 90vw)',
          initiatorRef: request.initiatorRef,
          onCloseFocus: 'initiator',
        }
      )
      .pipe(tap((state) => this.takeOverConfirmedFilters(state)))
  }

  private dialogInputs(request: FilterDialogSetup) {
    return {
      type: AddFilterDialogComponent,
      inputs: {
        columns: request.columns,
        data: this.state.data(),
        existingFilters: this.state.filters(),
        preselectColumnId: request.preselectColumnId,
      },
    }
  }

  /**
   * Takes over the filters the dialog confirmed. Its result pre-selects the existing values, so it
   * is non-empty even when the dialog was confirmed without any change.
   */
  private takeOverConfirmedFilters(state: DialogState<Filter[]> | null): void {
    if (state?.button === 'primary' && state.result && state.result.length > 0) {
      this.applyFilters(state.result)
    }
  }
}
