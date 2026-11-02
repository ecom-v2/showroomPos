

import { RouterProvider } from "react-router-dom"
import { router } from "./Routes/Routes"
import ErrorBoundary from "./Components/ErrorBoundary"


function App() {

  return (
    <>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
    </>
  )
}

export default App
