import { FiMapPin } from "react-icons/fi";
import ShopLocationFields from "../../../component/maps/ShopLocationFields";
import { MerchantSectionCard } from "./merchantTheme";

const MainLocationSection = ({ values, errors, setFieldValue, showError }) => {
  const locationErrors = errors.location || {};

  return (
    <MerchantSectionCard
      icon={FiMapPin}
      title="Main Location"
      description="Pick your shop on the map so nearby buyers can find you. The address fills in by itself."
      tint="green"
    >
      <ShopLocationFields
        location={values.location || {}}
        onChange={(next) => setFieldValue("location", next)}
        error={
          showError && (locationErrors.address || locationErrors.city || locationErrors.state)
            ? "Please pick your shop location on the map."
            : undefined
        }
      />
    </MerchantSectionCard>
  );
};

export default MainLocationSection;
