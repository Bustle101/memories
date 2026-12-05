import { Outlet } from 'react-router-dom'
import Header from '../header/Header'

function MainLayout({ albums, avatar }) {
  return (
    <>
      <Header albums={albums} avatar={avatar} />
      <Outlet />
    </>
  )
}

export default MainLayout