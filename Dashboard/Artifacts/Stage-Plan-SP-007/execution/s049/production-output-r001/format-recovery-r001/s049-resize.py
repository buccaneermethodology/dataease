from pathlib import Path
p=Path('core/core-frontend/src/views/chart/components/js/G2TooltipCarousel.ts');s=p.read_text();anchor='''    G2TooltipCarousel.resizeQueue.set(containerId, resizeTask)
    G2TooltipCarousel.drainResizeQueue()
  }''';new='''    G2TooltipCarousel.resizeQueue.set(containerId, resizeTask)
    G2TooltipCarousel.drainResizeQueue()
    return () => {
      if (G2TooltipCarousel.resizeQueue.get(containerId) === resizeTask)
        G2TooltipCarousel.resizeQueue.delete(containerId)
    }
  }''';assert anchor in s;s=s.replace(anchor,new,1);p.write_text(s)
p=Path('core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue');s=p.read_text();s=s.replace('  retainFilterPasteCleanupReport,','  retainFilterPasteCleanupReport,\n  filterPasteCleanupCallback,\n  type CleanupScope,',1);start=s.index('const clearG2ResizeSchedule = () => {');end=s.index('let g2Timer:',start);s=s[:start]+'''let currentResizeCleanup: CleanupScope | undefined
const resizeCleanupReports: Array<() => CleanupReport> = []
const clearG2ResizeSchedule = () => {
  const scope = currentResizeCleanup
  currentResizeCleanup = undefined
  g2ResizeTimer = undefined
  scope?.dispose()
}
'''+s[end:];s=s.replace("                initialCleanups: [\n                  { key: 'resize', cleanup: clearG2ResizeSchedule }\n                ],\n",'');s=s.replace("                initialCleanups: [{ key: 'resize', cleanup: clearG2ResizeSchedule }],\n",'');old='''      const resizeTimer = g2ResizeTimer
      g2ResizeTimer = undefined''';new='''      const resize = currentResizeCleanup
      currentResizeCleanup = undefined
      g2ResizeTimer = undefined''';assert old in s;s=s.replace(old,new,1);s=s.replace("      cleanup.add('chart:resize-timer', () => clearTimeout(resizeTimer))\n      cleanup.add('chart:resize-queue', () => G2TooltipCarousel.dequeueResize(containerId))", "      cleanup.add('chart:resize', () => { resize?.dispose() })\n      if (resize) reports.push(retainFilterPasteCleanupReport(() => resize.report()))\n      reports.push(...resizeCleanupReports)",1);# avoid duplicate resize identifier observer lower
s=s.replace('''      const resize = resizeObserver
      const intersection = intersectionObserver
      cleanup.add('chart:resize-observer', () => resize?.disconnect())''','''      const resizeObservation = resizeObserver
      const intersection = intersectionObserver
      cleanup.add('chart:resize-observer', () => resizeObservation?.disconnect())''',1)
# replace observer clear sites only after onMounted resize region
start=s.index('  const preSize = [offsetWidth, offsetHeight]');part=s[start:];part=part.replace('g2ResizeTimer && clearTimeout(g2ResizeTimer)','clearG2ResizeSchedule()');part=part.replace('''        g2ResizeTimer = setTimeout(() => {
          G2TooltipCarousel.enqueueResize(containerId, async () => {''','''        const resizeCleanup = createFilterPasteCleanupScope()
        currentResizeCleanup = resizeCleanup
        const resizeTimer = setTimeout(() => {
          const cancel = G2TooltipCarousel.enqueueResize(containerId, async () => {''',1);old='''          })
        }, 300)
      }
    }
    preSize''';new='''          })
          resizeCleanup.add('resize:queue', cancel)
        }, 300)
        g2ResizeTimer = resizeTimer
        resizeCleanup.add('resize:timer', () => clearTimeout(resizeTimer))
        resizeCleanupReports.push(retainFilterPasteCleanupReport(() => resizeCleanup.report()))
        if (resizeScope) resizeScope.replaceCleanup('resize', filterPasteCleanupCallback(resizeCleanup))
      }
    }
    preSize''';assert old in part;part=part.replace(old,new,1);s=s[:start]+part;p.write_text(s)
