import * as React from 'react'

type IconProps = React.SVGProps<SVGSVGElement>

const BaseIcon = React.forwardRef<SVGSVGElement, IconProps>(function BaseIcon(
  { className, ...props },
  ref,
) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="M3 7l9 5 9-5" fill="none" />
      <path d="M12 12v10" fill="none" />
    </svg>
  )
})

export const icons = {}

export const Activity = BaseIcon
export const AlertTriangle = BaseIcon
export const ArrowLeft = BaseIcon
export const ArrowRight = BaseIcon
export const Bell = BaseIcon
export const Building2 = BaseIcon
export const Calendar = BaseIcon
export const CheckCircle = BaseIcon
export const CheckIcon = BaseIcon
export const Check = BaseIcon
export const ChevronDownIcon = BaseIcon
export const ChevronDown = BaseIcon
export const ChevronLeftIcon = BaseIcon
export const ChevronLeft = BaseIcon
export const ChevronRightIcon = BaseIcon
export const ChevronRight = BaseIcon
export const ChevronUpIcon = BaseIcon
export const ChevronUp = BaseIcon
export const CircleIcon = BaseIcon
export const Circle = BaseIcon
export const Clock = BaseIcon
export const Droplet = BaseIcon
export const Edit = BaseIcon
export const Eye = BaseIcon
export const FileText = BaseIcon
export const Filter = BaseIcon
export const GripVerticalIcon = BaseIcon
export const GripVertical = BaseIcon
export const Heart = BaseIcon
export const HelpCircle = BaseIcon
export const Lock = BaseIcon
export const LogOut = BaseIcon
export const Mail = BaseIcon
export const MapPin = BaseIcon
export const MapPinned = BaseIcon
export const MinusIcon = BaseIcon
export const Minus = BaseIcon
export const MoreHorizontalIcon = BaseIcon
export const MoreHorizontal = BaseIcon
export const PanelLeftIcon = BaseIcon
export const PanelLeft = BaseIcon
export const Phone = BaseIcon
export const Plus = BaseIcon
export const SearchIcon = BaseIcon
export const Search = BaseIcon
export const Settings = BaseIcon
export const Moon = BaseIcon
export const Sun = BaseIcon
export const TrendingUp = BaseIcon
export const User = BaseIcon
export const UserCircle = BaseIcon
export const Users = BaseIcon
export const XIcon = BaseIcon
export const X = BaseIcon
export const XCircle = BaseIcon