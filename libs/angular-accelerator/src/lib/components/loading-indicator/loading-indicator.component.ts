import { Component } from '@angular/core'

@Component({
  standalone: false,
  selector: 'ocx-loading-indicator',
  templateUrl: './loading-indicator.component.html',
  styleUrls: ['./loading-indicator.component.scss'],
  host: { 'aria-hidden': 'true' },
})
export class LoadingIndicatorComponent {}
