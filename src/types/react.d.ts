declare namespace React {
  type ReactNode = any;
  type ReactElement = any;
  type PropsWithChildren<P = {}> = P & { children?: ReactNode };
  interface FunctionComponent<P = {}> {
    (props: PropsWithChildren<P>): ReactElement | null;
  }
  type FC<P = {}> = FunctionComponent<P>;
  type ComponentType<P = any> = FC<P>;
  type SetStateAction<S> = S | ((prevState: S) => S);
  type Dispatch<A> = (value: A) => void;
  interface RefObject<T> {
    readonly current: T | null;
  }
  interface MutableRefObject<T> {
    current: T;
  }
  interface SuspenseProps {
    fallback?: ReactNode;
    children?: ReactNode;
  }
  interface Context<T> {
    Provider: FC<{ value: T }>;
    Consumer: FC<{ children: (value: T) => ReactNode }>;
  }
  function createContext<T>(defaultValue: T): Context<T>;
  function useContext<T>(context: Context<T>): T;
  function useState<S>(initialState: S | (() => S)): [S, (value: SetStateAction<S>) => void];
  function useEffect(effect: () => void | (() => void), deps?: ReadonlyArray<any>): void;
  function useLayoutEffect(effect: () => void | (() => void), deps?: ReadonlyArray<any>): void;
  function useMemo<T>(factory: () => T, deps?: ReadonlyArray<any>): T;
  function useCallback<T extends (...args: any[]) => any>(
    callback: T,
    deps?: ReadonlyArray<any>
  ): T;
  function useRef<T>(initialValue: T): MutableRefObject<T>;
  function useRef<T>(initialValue: T | null): RefObject<T>;
  function lazy<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>): T;
  const Fragment: unique symbol;
  const Suspense: FC<SuspenseProps>;
}

declare module 'react' {
  export = React;
}

export as namespace React;

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}
