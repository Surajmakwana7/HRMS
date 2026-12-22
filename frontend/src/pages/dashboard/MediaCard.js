import * as React from "react";
import {
  Card,
  CardActions,
  CardMedia,
  CardContent,
  Button,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
// import  celebration  from "../../assets/celebration.jpg"
import  Bday  from "../../assets/pngtree-happy-birthday-simple-design-png-image_8823436.png"
import  anni  from "../../assets/work-anniversary-card-offices-companies-260nw-2357221435.jpg"

const useStyle = makeStyles((theme) => ({

  img : {
    // " & .css-muxve-MuiCardMedia-root":{
      backgroundSize: "contain", 
      backgroundRepeat: "no-repeat", 
      backgroundPosition: "center",
      height: "200px" 
    // }
  },

}))


export default function MediaCard(props) {
  const classes = useStyle();
  const { data, type } = props;
  
  return (
    <>
      <Card sx={{ maxWidth: 300, minHeight:330 }}>
        <CardMedia
          className={classes.img}
          sx={{ 
            height: 200
          }}
          image={
            data?.image ? 
            data?.image 
            :  type === "birthday" 
              ? Bday
              : anni  }
          title="Image"
        />
        {/* <div className={classes.div} > 
          <img src={data?.image} alt=""  className={classes.img} />
        </div> */}

        <CardContent>
          {type === "birthday" ? (
            <>
            <Typography gutterBottom variant="h6" component="div" sx={{ fontWeight:"bold"}}>
              Happy Birthday {data.first_name + " " + data.last_name} !
            </Typography>
             <Typography variant="body2" color="text.secondary">
             Wishing you joy, laughter, and all the happiness in
             the world on your special day! 🎉🎂
           </Typography>
           </>
          ) : (
            <>
            <Typography gutterBottom variant="h6" component="div" sx={{ fontWeight:"bold"}}>
              Happy Work-Anniversary {data.first_name + " " + data.last_name} !
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Cheers to Another Year of Great Work ! 🎉
            </Typography>
            </>
          )}
        </CardContent>
        {/* <CardActions>
        <Button size="small">Share</Button>
        <Button size="small">Learn More</Button>
      </CardActions> */}
      </Card>
    </>
  );
}
