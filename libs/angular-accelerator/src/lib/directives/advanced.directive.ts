import { Directive, DoCheck, TemplateRef, ViewContainerRef, inject } from '@angular/core'
import { SearchHeaderComponent } from '../components/search-header/search-header.component'

@Directive({ selector: '[ocxAdvanced]', standalone: false })
export class AdvancedDirective implements DoCheck {
  private readonly viewContainer = inject(ViewContainerRef)
  private readonly templateRef = inject<TemplateRef<any>>(TemplateRef, { optional: true })
  private readonly searchHeader: SearchHeaderComponent

  constructor() {
    const searchHeader = inject(SearchHeaderComponent, { optional: true })

    if (!searchHeader) {
      throw new Error('Advanced directive can only be used inside search header component')
    }
    this.searchHeader = searchHeader
    searchHeader.hasAdvanced.set(true)
  }
  ngDoCheck(): void {
    if (this.searchHeader.viewMode() === 'advanced') {
      if (this.templateRef && !this.viewContainer.length) {
        this.viewContainer.createEmbeddedView(this.templateRef)
      }
    } else {
      this.viewContainer.clear()
    }
  }
}
