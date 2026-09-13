import { createTheme } from '@mui/material/styles'

const theme = createTheme({
  palette: {
    primary: { main: '#18201f', contrastText: '#ffffff' },
    secondary: { main: '#d7ed8f', contrastText: '#29321b' },
    success: { main: '#45ad70' },
  },
  typography: {
    fontFamily: "'DM Sans', sans-serif",
    button: { textTransform: 'none', fontWeight: 700 },
  },
  shape: { borderRadius: 6 },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiIconButton: { defaultProps: { size: 'small' } },
  },
})

export default theme
