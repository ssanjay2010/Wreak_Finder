class DriverStatus:
    def get_status(self, driver, phone, eyes, attention):
        if not driver:
            status = "NO DRIVER"
        elif phone:
            status = "PHONE DISTRACTION"
        elif eyes == "CLOSED":
            status = "DROWSY"
        elif attention == "DISTRACTED":
            status = "DISTRACTED"
        else:
            status = "SAFE"

        return {
            "Driver": driver,
            "Phone": phone,
            "Eyes": eyes,
            "Attention": attention,
            "Status": status,
        }
