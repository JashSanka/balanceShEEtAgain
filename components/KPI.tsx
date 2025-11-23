interface KPIProps {
  title: string
  value: string | number
  change?: number
  changeLabel?: string
  icon?: string
  color?: 'primary' | 'accent' | 'warn' | 'success'
}

export default function KPI({ 
  title, 
  value, 
  change, 
  changeLabel, 
  icon, 
  color = 'primary' 
}: KPIProps) {
  const getColorClasses = () => {
    switch (color) {
      case 'accent':
        return 'bg-accent/10 text-accent border-accent/20'
      case 'warn':
        return 'bg-warn/10 text-warn border-warn/20'
      case 'success':
        return 'bg-green-50 text-green-600 border-green-200'
      default:
        return 'bg-primary/10 text-primary border-primary/20'
    }
  }

  const getChangeColor = () => {
    if (change === undefined) return ''
    return change >= 0 ? 'text-green-600' : 'text-red-600'
  }

  const getChangeIcon = () => {
    if (change === undefined) return ''
    return change >= 0 ? '↗' : '↘'
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          
          {change !== undefined && (
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${getChangeColor()}`}>
                {getChangeIcon()} {Math.abs(change)}%
              </span>
              {changeLabel && (
                <span className="text-sm text-gray-500 ml-1">{changeLabel}</span>
              )}
            </div>
          )}
        </div>
        
        {icon && (
          <div className={`w-12 h-12 rounded-lg border flex items-center justify-center ${getColorClasses()}`}>
            <span className="text-xl">{icon}</span>
          </div>
        )}
      </div>
    </div>
  )
}
