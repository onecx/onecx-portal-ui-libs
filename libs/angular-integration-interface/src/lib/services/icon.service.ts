import { Injectable, OnDestroy } from '@angular/core'
import { IconService as IconServiceInterface, IconClassType, IconTopic } from '@onecx/integration-interface'

@Injectable({ providedIn: 'root' })
export class IconService implements OnDestroy {
  private readonly iconServiceInterface = new IconServiceInterface()

  get iconTopic(): IconTopic {
    return this.iconServiceInterface.iconTopic
  }

  requestIconClass(name: string, type?: IconClassType): string {
    return this.iconServiceInterface.requestIconClass(name, type)
  }

  requestIconClassAsync(name: string, type?: IconClassType): Promise<string | null> {
    return this.iconServiceInterface.requestIconClassAsync(name, type)
  }

  ngOnDestroy(): void {
    this.iconServiceInterface.destroy()
  }
}
