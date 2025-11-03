import { useColorScheme } from "@mui/material/styles";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import SettingsBrightnessIcon from "@mui/icons-material/SettingsBrightness";

export default function ColorModeSelect() {
  const { mode, setMode } = useColorScheme();

  if (!mode) {
    return null;
  }

  const handleToggle = () => {
    if (mode === "light") {
      setMode("dark");
    } else if (mode === "dark") {
      setMode("system");
    } else {
      setMode("light");
    }
  };

  const getIcon = () => {
    switch (mode) {
      case "light":
        return <LightModeIcon />;
      case "dark":
        return <DarkModeIcon />;
      default:
        return <SettingsBrightnessIcon />;
    }
  };

  const getLabel = () => {
    switch (mode) {
      case "light":
        return "Light mode";
      case "dark":
        return "Dark mode";
      default:
        return "System mode";
    }
  };

  return (
    <Tooltip title={getLabel()}>
      <IconButton onClick={handleToggle} color="inherit">
        {getIcon()}
      </IconButton>
    </Tooltip>
  );
}

