// Minimal global type declarations to satisfy TS in environments without @types packages installed.
declare module "xlsx" {
  const whatever: any
  export = whatever
}

// Allow JSX in a minimal way if React types are not available to the compiler.
declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any
  }
}

// Minimal stubs for libraries when @types are not installed in the environment
declare module "react" {
  export const useState: any
  export const useEffect: any
  export const useRef: any
  export const useCallback: any
  export const useMemo: any
  const React: any
  export default React
}

declare module "lucide-react" {
  export const Settings: any
  export const Save: any
  export const FileUp: any
  export const AlertCircle: any
  export const Search: any
  export const ChevronDown: any
  export const Briefcase: any
  export const MapPin: any
  export const PlusCircle: any
  const icons: any
  export default icons
}
