import cv2


class UI:
    @staticmethod
    def draw(frame, data):
        overlay = frame.copy()
        cv2.rectangle(overlay, (15, 15), (510, 390), (25, 25, 25), -1)
        frame = cv2.addWeighted(overlay, 0.82, frame, 0.18, 0)

        def put(text, y, color=(255, 255, 255), scale=0.65, thick=2):
            cv2.putText(frame, text, (30, y),
                        cv2.FONT_HERSHEY_SIMPLEX, scale, color, thick,
                        cv2.LINE_AA)

        put("VEHICLE: TN02", 48, (0, 255, 255), 0.9, 3)
        put(f"Driver       : {'PRESENT' if data['Driver'] else 'ABSENT'}", 82)
        put(f"Eyes         : {data['Eyes']}", 112)
        put(f"Drowsiness   : {data['Drowsiness']}", 142)
        put(f"Attention    : {data['Attention']}", 172)
        put(f"Phone        : {'YES' if data['Phone'] else 'NO'}", 202)
        put(f"Speed        : {data['Speed']:.1f} km/h", 232)
        put(f"Limit        : {data['SpeedLimit']:.1f} km/h", 262)
        put(f"Zone         : {data['SpeedZone']}", 292)
        put(f"Overspeeding : {'YES' if data['Overspeeding'] else 'NO'}", 322)
        put(f"Accident     : {'YES' if data['Accident'] else 'NO'}", 352)

        status_color = (0, 0, 255) if data["Status"] != "SAFE" else (0, 255, 0)
        put(f"STATUS: {data['Status']}", 382, status_color, 0.72, 3)

        return frame
